import type { Budget, ISODate, MonthKey, Transaction, TransactionType } from '@/types';
import { OVERALL_BUDGET_ID } from '@/types';
import { daysInRange, monthRange, parseISODate, todayISO, type DateRange } from '@/utils/dates';

/*
 * Pure financial calculations. Everything is derived from transaction
 * records on demand: no running totals are stored, so figures can never
 * drift out of step with the underlying data. All inputs/outputs are paise.
 */

export interface Totals {
  income: number;
  expense: number;
  /** income − expense; negative when overspent. */
  balance: number;
  count: number;
}

export function sumTotals(transactions: readonly Transaction[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (t.type === 'income') income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, balance: income - expense, count: transactions.length };
}

export function inRange(transactions: readonly Transaction[], range: DateRange): Transaction[] {
  return transactions.filter((t) => t.date >= range.start && t.date <= range.end);
}

export interface CategoryTotal {
  categoryId: string;
  total: number;
  count: number;
  /** Share of the type's total, 0–1. */
  share: number;
}

/** Totals per category for one type, largest first. */
export function totalsByCategory(transactions: readonly Transaction[], type: TransactionType): CategoryTotal[] {
  const map = new Map<string, { total: number; count: number }>();
  let grand = 0;
  for (const t of transactions) {
    if (t.type !== type) continue;
    const entry = map.get(t.categoryId) ?? { total: 0, count: 0 };
    entry.total += t.amount;
    entry.count += 1;
    map.set(t.categoryId, entry);
    grand += t.amount;
  }
  return [...map.entries()]
    .map(([categoryId, v]) => ({ categoryId, total: v.total, count: v.count, share: grand > 0 ? v.total / grand : 0 }))
    .sort((a, b) => b.total - a.total || a.categoryId.localeCompare(b.categoryId));
}

export interface DayTotal {
  date: ISODate;
  income: number;
  expense: number;
}

/** One entry per calendar day in the range, including days with nothing recorded. */
export function dailyTotals(transactions: readonly Transaction[], range: DateRange): DayTotal[] {
  const byDay = new Map<ISODate, DayTotal>(daysInRange(range).map((d) => [d, { date: d, income: 0, expense: 0 }]));
  for (const t of transactions) {
    const day = byDay.get(t.date);
    if (!day) continue;
    if (t.type === 'income') day.income += t.amount;
    else day.expense += t.amount;
  }
  return [...byDay.values()];
}

export interface MonthTotal extends Totals {
  month: MonthKey;
}

/** Totals for each listed month (oldest first), from any set of transactions. */
export function monthlyTotals(transactions: readonly Transaction[], months: readonly MonthKey[]): MonthTotal[] {
  const buckets = new Map<MonthKey, Transaction[]>(months.map((m) => [m, []]));
  for (const t of transactions) buckets.get(t.date.slice(0, 7))?.push(t);
  return months.map((month) => ({ month, ...sumTotals(buckets.get(month) ?? []) }));
}

export interface MonthPace {
  /** Days of the month counted so far (all days for past months, 0 for future ones). */
  daysElapsed: number;
  daysInMonth: number;
  /** Average spend per elapsed day. */
  dailyAverage: number;
  /** Straight-line projection of spending to month end. */
  projectedExpense: number;
  /** Spending on `today` (0 when today is outside the month). */
  spentToday: number;
}

export function monthPace(transactions: readonly Transaction[], month: MonthKey, today: ISODate = todayISO()): MonthPace {
  const range = monthRange(month);
  const daysInMonth = parseISODate(range.end).getDate();
  let daysElapsed: number;
  if (today > range.end) daysElapsed = daysInMonth;
  else if (today < range.start) daysElapsed = 0;
  else daysElapsed = parseISODate(today).getDate();

  const expenses = transactions.filter((t) => t.type === 'expense' && t.date >= range.start && t.date <= range.end);
  const spent = expenses.reduce((s, t) => s + t.amount, 0);
  const spentToday = expenses.filter((t) => t.date === today).reduce((s, t) => s + t.amount, 0);
  // Averages and projections are estimates: round them to whole rupees.
  const dailyAverage = daysElapsed > 0 ? roundToRupee(spent / daysElapsed) : 0;
  const projectedExpense = daysElapsed > 0 ? roundToRupee((spent / daysElapsed) * daysInMonth) : 0;
  return { daysElapsed, daysInMonth, dailyAverage, projectedExpense, spentToday };
}

/** Rounds a paise value to the nearest whole rupee (still in paise). */
export function roundToRupee(paise: number): number {
  return Math.round(paise / 100) * 100;
}

export type BudgetLevel = 'ok' | 'warning' | 'over';

export interface BudgetStatus {
  categoryId: string;
  limit: number;
  spent: number;
  /** limit − spent; negative when over. */
  remaining: number;
  /** spent / limit (may exceed 1). */
  ratio: number;
  level: BudgetLevel;
}

export function budgetLevel(spent: number, limit: number, warningThreshold: number): BudgetLevel {
  if (limit <= 0) return 'ok';
  if (spent > limit) return 'over';
  if (spent >= limit * warningThreshold) return 'warning';
  return 'ok';
}

/**
 * Budget progress for one month. The overall budget is compared with all
 * expenses; category budgets with their category's expenses.
 */
export function budgetStatuses(
  budgets: readonly Budget[],
  monthTransactions: readonly Transaction[],
  warningThreshold: number,
): BudgetStatus[] {
  const expenses = monthTransactions.filter((t) => t.type === 'expense');
  const spentBy = new Map<string, number>();
  let totalSpent = 0;
  for (const t of expenses) {
    spentBy.set(t.categoryId, (spentBy.get(t.categoryId) ?? 0) + t.amount);
    totalSpent += t.amount;
  }
  return budgets.map((b) => {
    const spent = b.categoryId === OVERALL_BUDGET_ID ? totalSpent : (spentBy.get(b.categoryId) ?? 0);
    return {
      categoryId: b.categoryId,
      limit: b.amount,
      spent,
      remaining: b.amount - spent,
      ratio: b.amount > 0 ? spent / b.amount : 0,
      level: budgetLevel(spent, b.amount, warningThreshold),
    };
  });
}

/** Percentage change from `previous` to `current`; null when there is no baseline. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export interface DayGroup {
  date: ISODate;
  transactions: Transaction[];
  income: number;
  expense: number;
}

/** Groups transactions by day (newest day first), keeping the order given within each day. */
export function groupByDay(transactions: readonly Transaction[]): DayGroup[] {
  const groups = new Map<ISODate, DayGroup>();
  for (const t of transactions) {
    let g = groups.get(t.date);
    if (!g) {
      g = { date: t.date, transactions: [], income: 0, expense: 0 };
      groups.set(t.date, g);
    }
    g.transactions.push(t);
    if (t.type === 'income') g.income += t.amount;
    else g.expense += t.amount;
  }
  return [...groups.values()].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** Newest first: by date, then by creation time. */
export function compareNewestFirst(a: Transaction, b: Transaction): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return b.createdAt - a.createdAt;
}
