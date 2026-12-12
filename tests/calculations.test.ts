import { describe, expect, it } from 'vitest';
import type { Transaction } from '@/types';
import { OVERALL_BUDGET_ID } from '@/types';
import {
  budgetLevel,
  budgetStatuses,
  dailyTotals,
  groupByDay,
  monthPace,
  monthlyTotals,
  percentChange,
  sumTotals,
  totalsByCategory,
} from '@/services/calculations';
import { applyQuery, DEFAULT_QUERY } from '@/services/transactionQuery';
import { buildDefaultCategories } from '@/db/defaults';

let seq = 0;
function tx(partial: Partial<Transaction>): Transaction {
  seq += 1;
  return {
    id: `t${seq}`,
    type: 'expense',
    amount: 100,
    categoryId: 'cat-food',
    date: '2026-12-01',
    paymentMethod: 'upi',
    description: '',
    createdAt: seq,
    updatedAt: seq,
    ...partial,
  };
}

const sample: Transaction[] = [
  tx({ type: 'income', amount: 5_000_000, categoryId: 'cat-salary', date: '2026-12-01' }),
  tx({ amount: 25_050, categoryId: 'cat-food', date: '2026-12-01', description: 'Lunch with team' }),
  tx({ amount: 1_99_900, categoryId: 'cat-shopping', date: '2026-12-03', description: 'Shoes' }),
  tx({ amount: 10, categoryId: 'cat-food', date: '2026-12-03', description: 'Chai' }),
  tx({ amount: 20, categoryId: 'cat-food', date: '2026-12-10' }),
  tx({ amount: 1_500_000, categoryId: 'cat-rent', date: '2026-11-05' }),
];

describe('sumTotals', () => {
  it('adds income and expense separately and exactly', () => {
    const t = sumTotals(sample);
    expect(t.income).toBe(5_000_000);
    expect(t.expense).toBe(25_050 + 1_99_900 + 10 + 20 + 1_500_000);
    expect(t.balance).toBe(t.income - t.expense);
    expect(t.count).toBe(6);
  });
  it('sums many small paise amounts without drift', () => {
    const many = Array.from({ length: 1000 }, () => tx({ amount: 1 }));
    expect(sumTotals(many).expense).toBe(1000);
  });
  it('handles an empty list', () => {
    expect(sumTotals([])).toEqual({ income: 0, expense: 0, balance: 0, count: 0 });
  });
});

describe('totalsByCategory', () => {
  it('ranks categories and computes shares for one type', () => {
    const rows = totalsByCategory(sample, 'expense');
    expect(rows.map((r) => r.categoryId)).toEqual(['cat-rent', 'cat-shopping', 'cat-food']);
    expect(rows[2]?.total).toBe(25_080);
    expect(rows[2]?.count).toBe(3);
    expect(rows.reduce((s, r) => s + r.share, 0)).toBeCloseTo(1, 10);
  });
});

describe('dailyTotals', () => {
  it('returns every day in the range, including empty ones', () => {
    const days = dailyTotals(sample, { start: '2026-12-01', end: '2026-12-04' });
    expect(days).toHaveLength(4);
    expect(days[0]).toEqual({ date: '2026-12-01', income: 5_000_000, expense: 25_050 });
    expect(days[1]).toEqual({ date: '2026-12-02', income: 0, expense: 0 });
    expect(days[2]?.expense).toBe(1_99_910);
  });
});

describe('monthlyTotals', () => {
  it('buckets by calendar month', () => {
    const months = monthlyTotals(sample, ['2026-10', '2026-11', '2026-12']);
    expect(months[0]?.expense).toBe(0);
    expect(months[1]?.expense).toBe(1_500_000);
    expect(months[2]?.income).toBe(5_000_000);
  });
});

describe('monthPace', () => {
  it('averages over elapsed days of the current month', () => {
    const pace = monthPace(sample, '2026-12', '2026-12-10');
    const spent = 25_050 + 1_99_900 + 10 + 20;
    expect(pace.daysElapsed).toBe(10);
    expect(pace.daysInMonth).toBe(31);
    expect(pace.dailyAverage).toBe(Math.round(spent / 10 / 100) * 100);
    expect(pace.projectedExpense).toBe(Math.round(((spent / 10) * 31) / 100) * 100);
    expect(pace.dailyAverage % 100).toBe(0);
    expect(pace.spentToday).toBe(20);
  });
  it('uses the whole month for past months and zero for future ones', () => {
    expect(monthPace(sample, '2026-11', '2026-12-10').daysElapsed).toBe(30);
    expect(monthPace(sample, '2027-01', '2026-12-10')).toMatchObject({ daysElapsed: 0, dailyAverage: 0 });
  });
});

describe('budgets', () => {
  it('classifies levels at the threshold boundaries', () => {
    expect(budgetLevel(79, 100, 0.8)).toBe('ok');
    expect(budgetLevel(80, 100, 0.8)).toBe('warning');
    expect(budgetLevel(100, 100, 0.8)).toBe('warning');
    expect(budgetLevel(101, 100, 0.8)).toBe('over');
  });
  it('compares overall and category budgets with the right spending', () => {
    const december = sample.filter((t) => t.date.startsWith('2026-12'));
    const statuses = budgetStatuses(
      [
        { id: 'b1', categoryId: OVERALL_BUDGET_ID, amount: 2_00_000, updatedAt: 0 },
        { id: 'b2', categoryId: 'cat-food', amount: 30_000, updatedAt: 0 },
        { id: 'b3', categoryId: 'cat-travel', amount: 10_000, updatedAt: 0 },
      ],
      december,
      0.8,
    );
    expect(statuses[0]).toMatchObject({ spent: 2_24_980, level: 'over', remaining: -24_980 });
    expect(statuses[1]).toMatchObject({ spent: 25_080, level: 'warning' });
    expect(statuses[2]).toMatchObject({ spent: 0, level: 'ok', ratio: 0 });
  });
});

describe('percentChange', () => {
  it('returns null without a baseline', () => {
    expect(percentChange(100, 0)).toBeNull();
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
  });
});

describe('groupByDay', () => {
  it('groups newest day first with daily totals', () => {
    const groups = groupByDay(sample);
    expect(groups.map((g) => g.date)).toEqual(['2026-12-10', '2026-12-03', '2026-12-01', '2026-11-05']);
    expect(groups[2]).toMatchObject({ income: 5_000_000, expense: 25_050 });
  });
});

describe('applyQuery', () => {
  const cats = new Map(buildDefaultCategories().map((c) => [c.id, c]));
  it('searches descriptions and category names, case-insensitively', () => {
    expect(applyQuery(sample, { ...DEFAULT_QUERY, search: 'LUNCH' }, cats)).toHaveLength(1);
    expect(applyQuery(sample, { ...DEFAULT_QUERY, search: 'rent' }, cats)).toHaveLength(1);
  });
  it('filters by type, category and date range', () => {
    expect(applyQuery(sample, { ...DEFAULT_QUERY, type: 'income' }, cats)).toHaveLength(1);
    expect(applyQuery(sample, { ...DEFAULT_QUERY, categoryId: 'cat-food' }, cats)).toHaveLength(3);
    expect(applyQuery(sample, { ...DEFAULT_QUERY, from: '2026-12-02', to: '2026-12-09' }, cats)).toHaveLength(2);
  });
  it('sorts by amount and date', () => {
    const byAmount = applyQuery(sample, { ...DEFAULT_QUERY, sort: 'amount-desc' }, cats);
    expect(byAmount[0]?.amount).toBe(5_000_000);
    const oldest = applyQuery(sample, { ...DEFAULT_QUERY, sort: 'date-asc' }, cats);
    expect(oldest[0]?.date).toBe('2026-11-05');
  });
});
