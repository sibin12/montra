import { useMemo, useState } from 'react';
import { addDays, format } from 'date-fns';
import { ChartPie, ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { PAYMENT_METHODS, type Category, type MonthKey, type Transaction } from '@/types';
import { useCategoryMap, useSettings, useTransactionsInRange } from '@/hooks/useData';
import { useMonth } from '@/hooks/useMonth';
import {
  compareNewestFirst,
  dailyTotals,
  inRange,
  monthlyTotals,
  percentChange,
  roundToRupee,
  sumTotals,
  totalsByCategory,
} from '@/services/calculations';
import {
  formatDayMonth,
  formatMonthLong,
  monthRange,
  parseISODate,
  shiftMonth,
  toISODate,
  todayISO,
  weekRange,
  type DateRange,
} from '@/utils/dates';
import { formatMoney, percent } from '@/utils/money';
import { paletteFor } from '@/utils/palette';
import { Card, CardHeader } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/layout/PageHeader';
import { MonthSwitcher } from '@/components/layout/MonthSwitcher';
import { CategoryDonut, DailyBarChart, MonthlyTrendChart } from '@/components/charts';
import { PAYMENT_LABELS } from '@/features/transactions/TransactionForm';
import { useTransactionEditor } from '@/features/transactions/TransactionEditor';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { cn } from '@/components/ui/cn';

type Period = 'week' | 'month';

const TREND_MONTHS = 6;

export function ReportsPage() {
  const [period, setPeriod] = useState<Period>('month');
  const { month } = useMonth();
  const settings = useSettings();
  const weekStartsOn = settings?.weekStartsOn ?? 1;
  const [weekAnchor, setWeekAnchor] = useState(todayISO);

  const current: DateRange = useMemo(
    () => (period === 'month' ? monthRange(month) : weekRange(parseISODate(weekAnchor), weekStartsOn)),
    [period, month, weekAnchor, weekStartsOn],
  );
  const previous: DateRange = useMemo(
    () =>
      period === 'month'
        ? monthRange(shiftMonth(month, -1))
        : weekRange(addDays(parseISODate(weekAnchor), -7), weekStartsOn),
    [period, month, weekAnchor, weekStartsOn],
  );
  const trendMonths: MonthKey[] = useMemo(() => {
    const end = current.end.slice(0, 7);
    return Array.from({ length: TREND_MONTHS }, (_, i) => shiftMonth(end, i - (TREND_MONTHS - 1)));
  }, [current.end]);

  // One query covering the trend window, the previous period and the current one.
  const loadRange = useMemo(
    () => ({
      start: [monthRange(trendMonths[0] ?? month).start, previous.start].sort()[0] ?? previous.start,
      end: current.end,
    }),
    [trendMonths, month, previous.start, current.end],
  );
  const all = useTransactionsInRange(loadRange);
  const categories = useCategoryMap();
  const editor = useTransactionEditor();

  const report = useMemo(() => {
    if (!all) return null;
    const now = inRange(all, current);
    const before = inRange(all, previous);
    return {
      now,
      totals: sumTotals(now),
      previousTotals: sumTotals(before),
      days: dailyTotals(now, current),
      // Days of the period that have started (today counts), so averages for the current period are fair.
      elapsedDays: dailyTotals([], current).filter((d) => d.date <= todayISO()).length,
      expenseByCategory: totalsByCategory(now, 'expense'),
      incomeByCategory: totalsByCategory(now, 'income'),
      previousByCategory: new Map(totalsByCategory(before, 'expense').map((c) => [c.categoryId, c.total])),
      trend: monthlyTotals(all, trendMonths),
      top: now
        .filter((t) => t.type === 'expense')
        .sort((a, b) => b.amount - a.amount || compareNewestFirst(a, b))
        .slice(0, 5),
      byMethod: PAYMENT_METHODS.map((m) => ({
        method: m,
        total: now.filter((t) => t.type === 'expense' && t.paymentMethod === m).reduce((s, t) => s + t.amount, 0),
      })).filter((m) => m.total > 0),
    };
  }, [all, current, previous, trendMonths]);

  const isThisWeek = period === 'week' && current.start <= todayISO() && todayISO() <= current.end;
  const periodName = period === 'month' ? formatMonthLong(month) : weekLabel(current);
  const prevName = period === 'month' ? 'last month' : 'last week';

  return (
    <>
      <PageHeader
        title="Reports"
        actions={
          <>
            <Segmented
              label="Report period"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'week', label: 'Week' },
                { value: 'month', label: 'Month' },
              ]}
            />
            {period === 'month' ? (
              <MonthSwitcher />
            ) : (
              <div className="flex items-center gap-1">
                <IconButton label="Previous week" size="sm" onClick={() => setWeekAnchor((a) => toISODate(addDays(parseISODate(a), -7)))}>
                  <ChevronLeft className="size-5" />
                </IconButton>
                <span className="min-w-[8.5rem] text-center text-[15px] font-semibold tracking-tight">{weekLabel(current)}</span>
                <IconButton label="Next week" size="sm" onClick={() => setWeekAnchor((a) => toISODate(addDays(parseISODate(a), 7)))}>
                  <ChevronRight className="size-5" />
                </IconButton>
                {!isThisWeek && (
                  <button
                    type="button"
                    onClick={() => setWeekAnchor(todayISO())}
                    className="ml-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
                  >
                    This week
                  </button>
                )}
              </div>
            )}
          </>
        }
      />

      {!report || !categories ? (
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <SummaryTile label="Spent" value={report.totals.expense} previous={report.previousTotals.expense} prevName={prevName} lowerIsBetter />
            <SummaryTile label="Earned" value={report.totals.income} previous={report.previousTotals.income} prevName={prevName} />
            <Card className="p-5">
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Saved</p>
              <p className={cn('mt-1 text-2xl font-semibold tracking-tight tabular', report.totals.balance < 0 && 'text-rose-600 dark:text-rose-400')}>
                {formatMoney(report.totals.balance)}
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {report.totals.income > 0
                  ? `Savings rate ${percent(Math.max(report.totals.balance, 0), report.totals.income)}%`
                  : 'No income recorded in this period'}
              </p>
            </Card>
          </div>

          {report.totals.count === 0 ? (
            <Card>
              <EmptyState icon={<ChartPie className="size-6" />} title={`No transactions in ${periodName}`}>
                Reports fill in as you record income and expenses. Try another {period}.
              </EmptyState>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader
                  title={period === 'month' ? 'Spending by day' : 'This week, day by day'}
                  subtitle={`Average ${formatMoney(roundToRupee(report.totals.expense / Math.max(1, report.elapsedDays)))} a day${report.elapsedDays < report.days.length ? ` over ${report.elapsedDays} day${report.elapsedDays === 1 ? '' : 's'} so far` : ''}`}
                />
                <div className="px-2 pt-3 pb-3 sm:px-3">
                  <DailyBarChart days={report.days} today={todayISO()} height={220} />
                </div>
                {period === 'month' && <WeeklyBreakdown days={report.days} weekStartsOn={weekStartsOn} />}
              </Card>

              <div className="grid gap-5 lg:grid-cols-2">
                <Card>
                  <CardHeader title="Spending by category" subtitle={`Compared with ${prevName}`} />
                  <CategoryTable
                    rows={report.expenseByCategory}
                    previous={report.previousByCategory}
                    categories={categories}
                    total={report.totals.expense}
                  />
                </Card>
                <div className="space-y-5">
                  <Card>
                    <CardHeader title="Biggest expenses" />
                    <div className="px-2 pt-2 pb-2">
                      {report.top.length === 0 ? (
                        <p className="px-3 pb-4 text-sm text-zinc-500">No expenses in this period.</p>
                      ) : (
                        report.top.map((t: Transaction) => (
                          <TransactionRow key={t.id} tx={t} category={categories.get(t.categoryId)} onOpen={editor.openEdit} showDate />
                        ))
                      )}
                    </div>
                  </Card>
                  {report.byMethod.length > 0 && (
                    <Card>
                      <CardHeader title="How you paid" />
                      <ul className="space-y-2.5 px-5 pt-4 pb-5">
                        {report.byMethod
                          .sort((a, b) => b.total - a.total)
                          .map((m) => (
                            <li key={m.method} className="flex items-center gap-3 text-sm">
                              <span className="w-12 font-medium">{PAYMENT_LABELS[m.method]}</span>
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                                <div
                                  className="h-full rounded-full bg-zinc-800 dark:bg-zinc-300"
                                  style={{ width: `${Math.max(2, (m.total / report.totals.expense) * 100)}%` }}
                                />
                              </div>
                              <span className="w-24 text-right font-medium tabular">{formatMoney(m.total)}</span>
                            </li>
                          ))}
                      </ul>
                    </Card>
                  )}
                </div>
              </div>

              {report.incomeByCategory.length > 0 && (
                <Card>
                  <CardHeader title="Income sources" />
                  <ul className="grid gap-x-8 px-5 pt-3 pb-4 sm:grid-cols-2">
                    {report.incomeByCategory.map((r) => {
                      const c = categories.get(r.categoryId);
                      return (
                        <li key={r.categoryId} className="flex items-center gap-3 py-2">
                          <CategoryIcon category={c} size="sm" />
                          <span className="min-w-0 flex-1 truncate text-sm font-medium">{c?.name ?? 'Unknown'}</span>
                          <span className="text-sm font-semibold text-brand-700 tabular dark:text-brand-400">{formatMoney(r.total)}</span>
                          <span className="w-9 text-right text-xs text-zinc-400 tabular">{Math.round(r.share * 100)}%</span>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              )}
            </>
          )}

          <Card>
            <CardHeader title="Income vs expenses" subtitle={`Last ${TREND_MONTHS} months`} />
            <div className="px-2 pt-3 pb-4 sm:px-3">
              <MonthlyTrendChart months={report.trend} height={250} />
            </div>
            <TrendTable trend={report.trend} />
          </Card>
        </div>
      )}
    </>
  );
}

function weekLabel(r: DateRange): string {
  const s = parseISODate(r.start);
  const e = parseISODate(r.end);
  return s.getMonth() === e.getMonth() ? `${format(s, 'd')}–${format(e, 'd MMM')}` : `${formatDayMonth(r.start)} – ${formatDayMonth(r.end)}`;
}

function SummaryTile({
  label,
  value,
  previous,
  prevName,
  lowerIsBetter = false,
}: {
  label: string;
  value: number;
  previous: number;
  prevName: string;
  lowerIsBetter?: boolean;
}) {
  const change = percentChange(value, previous);
  const good = change === null || change === 0 ? null : lowerIsBetter ? change < 0 : change > 0;
  return (
    <Card className="p-5">
      <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular">{formatMoney(value)}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
        {change === null ? (
          `Nothing to compare with ${prevName}`
        ) : (
          <>
            {change >= 0 ? <TrendingUp className="size-3.5" aria-hidden /> : <TrendingDown className="size-3.5" aria-hidden />}
            <span
              className={cn(
                'font-medium',
                good === null ? 'text-zinc-600 dark:text-zinc-300' : good ? 'text-brand-700 dark:text-brand-400' : 'text-rose-600 dark:text-rose-400',
              )}
            >
              {change > 0 ? '+' : ''}
              {change}%
            </span>
            vs {prevName}
          </>
        )}
      </p>
    </Card>
  );
}

function WeeklyBreakdown({ days, weekStartsOn }: { days: ReturnType<typeof dailyTotals>; weekStartsOn: 0 | 1 }) {
  const weeks: Array<{ start: string; end: string; expense: number; income: number }> = [];
  for (const d of days) {
    const dow = parseISODate(d.date).getDay();
    const last = weeks[weeks.length - 1];
    if (!last || dow === weekStartsOn) weeks.push({ start: d.date, end: d.date, expense: d.expense, income: d.income });
    else {
      last.end = d.date;
      last.expense += d.expense;
      last.income += d.income;
    }
  }
  const max = Math.max(...weeks.map((w) => w.expense), 1);
  return (
    <div className="border-t border-zinc-950/[0.05] px-5 py-4 dark:border-white/[0.06]">
      <h3 className="mb-3 text-sm font-semibold">Week by week</h3>
      <ul className="space-y-2">
        {weeks.map((w) => (
          <li key={w.start} className="flex items-center gap-3 text-sm">
            <span className="w-28 shrink-0 text-zinc-500 tabular dark:text-zinc-400">
              {formatDayMonth(w.start)}
              {w.start !== w.end && `–${parseISODate(w.end).getDate()}`}
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div className="h-full rounded-full bg-zinc-800 dark:bg-zinc-300" style={{ width: `${(w.expense / max) * 100}%` }} />
            </div>
            <span className="w-24 text-right font-medium tabular">{formatMoney(w.expense)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CategoryTable({
  rows,
  previous,
  categories,
  total,
}: {
  rows: ReturnType<typeof totalsByCategory>;
  previous: Map<string, number>;
  categories: Map<string, Category>;
  total: number;
}) {
  if (rows.length === 0) return <p className="px-5 pt-3 pb-5 text-sm text-zinc-500">No expenses in this period.</p>;
  const slices = rows.map((r) => {
    const c = categories.get(r.categoryId);
    return { id: r.categoryId, name: c?.name ?? 'Unknown', value: r.total, color: paletteFor(c?.color ?? 'stone').hex };
  });
  return (
    <div className="px-5 pt-3 pb-4">
      <div className="relative mx-auto max-w-[220px]">
        <CategoryDonut slices={slices} height={200} />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-zinc-500">Total</span>
          <span className="text-lg font-semibold tabular">{formatMoney(total, { compact: true })}</span>
        </div>
      </div>
      <table className="mt-4 w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th>Category</th>
            <th>Amount</th>
            <th>Share</th>
            <th>Change</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const c = categories.get(r.categoryId);
            const change = percentChange(r.total, previous.get(r.categoryId) ?? 0);
            return (
              <tr key={r.categoryId} className="border-t border-zinc-950/[0.05] first:border-0 dark:border-white/[0.06]">
                <td className="py-2.5 pr-2">
                  <span className="flex items-center gap-2.5">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: paletteFor(c?.color ?? 'stone').hex }} aria-hidden />
                    <span className="truncate font-medium">{c?.name ?? 'Unknown'}</span>
                    <span className="text-xs text-zinc-400">×{r.count}</span>
                  </span>
                </td>
                <td className="py-2.5 text-right font-semibold whitespace-nowrap tabular">{formatMoney(r.total)}</td>
                <td className="w-12 py-2.5 text-right text-xs text-zinc-400 tabular">{Math.round(r.share * 100)}%</td>
                <td
                  className={cn(
                    'w-14 py-2.5 text-right text-xs tabular',
                    change === null || change === 0
                      ? 'text-zinc-400'
                      : change > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-brand-700 dark:text-brand-400',
                  )}
                >
                  {change === null ? 'new' : `${change > 0 ? '+' : ''}${change}%`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TrendTable({ trend }: { trend: ReturnType<typeof monthlyTotals> }) {
  return (
    <div className="overflow-x-auto border-t border-zinc-950/[0.05] dark:border-white/[0.06]">
      <table className="w-full min-w-[480px] text-sm">
        <thead>
          <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400">
            <th className="px-5 py-2.5 font-medium">Month</th>
            <th className="px-2 py-2.5 text-right font-medium">Income</th>
            <th className="px-2 py-2.5 text-right font-medium">Expenses</th>
            <th className="px-5 py-2.5 text-right font-medium">Net</th>
          </tr>
        </thead>
        <tbody>
          {[...trend].reverse().map((m) => (
            <tr key={m.month} className="border-t border-zinc-950/[0.05] dark:border-white/[0.06]">
              <td className="px-5 py-2.5 font-medium">{formatMonthLong(m.month)}</td>
              <td className="px-2 py-2.5 text-right text-brand-700 tabular dark:text-brand-400">{formatMoney(m.income)}</td>
              <td className="px-2 py-2.5 text-right tabular">{formatMoney(m.expense)}</td>
              <td className={cn('px-5 py-2.5 text-right font-semibold tabular', m.balance < 0 && 'text-rose-600 dark:text-rose-400')}>
                {formatMoney(m.balance, { signed: true })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
