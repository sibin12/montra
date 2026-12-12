import { useMemo } from 'react';
import { Activity, AlertTriangle, CalendarDays, ChevronRight, HardDrive, Plus, ReceiptText, ShieldCheck, TrendingUp, Wallet } from 'lucide-react';
import { OVERALL_BUDGET_ID, type Category, type Transaction } from '@/types';
import { isDemoMode } from '@/db/database';
import { useBudgets, useCategoryMap, useSettings, useTransactionCount, useTransactionsInRange } from '@/hooks/useData';
import { useMonth } from '@/hooks/useMonth';
import { href } from '@/hooks/useRoute';
import {
  budgetStatuses,
  compareNewestFirst,
  dailyTotals,
  monthPace,
  sumTotals,
  totalsByCategory,
} from '@/services/calculations';
import { monthRange, todayISO, formatMonthLong } from '@/utils/dates';
import { formatMoney, percent } from '@/utils/money';
import { paletteFor } from '@/utils/palette';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { ProgressBar } from '@/components/ui/Progress';
import { PageHeader } from '@/components/layout/PageHeader';
import { MonthSwitcher } from '@/components/layout/MonthSwitcher';
import { DailyBarChart } from '@/components/charts';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { useTransactionEditor } from '@/features/transactions/TransactionEditor';
import { WelcomeCard } from './WelcomeCard';
import { BalanceHero } from './BalanceHero';
import { StatTile } from '@/components/ui/StatTile';

const BACKUP_NUDGE_DAYS = 30;

function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function DashboardPage() {
  const { month, isCurrent } = useMonth();
  const range = useMemo(() => monthRange(month), [month]);
  const transactions = useTransactionsInRange(range);
  const categories = useCategoryMap();
  const settings = useSettings();
  const budgets = useBudgets();
  const totalCount = useTransactionCount();
  const editor = useTransactionEditor();
  const today = todayISO();

  const stats = useMemo(() => {
    if (!transactions) return null;
    return {
      totals: sumTotals(transactions),
      pace: monthPace(transactions, month, today),
      days: dailyTotals(transactions, range),
      byCategory: totalsByCategory(transactions, 'expense'),
      recent: [...transactions].sort(compareNewestFirst).slice(0, 6),
    };
  }, [transactions, month, range, today]);

  const loading = !stats || !categories || !settings || !budgets || totalCount === undefined;

  if (!loading && totalCount === 0) {
    return (
      <>
        <PageHeader title="Welcome" />
        <WelcomeCard onAdd={() => editor.openNew('expense')} onAddIncome={() => editor.openNew('income')} />
      </>
    );
  }

  const budgetAlerts =
    !loading && transactions
      ? budgetStatuses(budgets, transactions, settings.budgetWarningThreshold).filter((s) => s.level !== 'ok')
      : [];
  const overall = !loading && transactions ? budgetStatuses(budgets.filter((b) => b.categoryId === OVERALL_BUDGET_ID), transactions, settings.budgetWarningThreshold)[0] : undefined;
  const backupDue =
    !loading &&
    !isDemoMode() &&
    (totalCount ?? 0) > 0 &&
    (settings.lastBackupAt === null || Date.now() - settings.lastBackupAt > BACKUP_NUDGE_DAYS * 86_400_000);

  return (
    <>
      <PageHeader eyebrow={greeting()} title="Overview" actions={<MonthSwitcher />} />

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-5">
          <div className="grid gap-4 xl:grid-cols-5">
            <BalanceHero totals={stats.totals} periodLabel={formatMonthLong(month)} className="xl:col-span-3" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 xl:col-span-2 xl:grid-cols-2">
              {isCurrent ? (
                <StatTile icon={<CalendarDays className="size-4" />} label="Spent today" value={formatMoney(stats.pace.spentToday)} hint="so far" />
              ) : (
                <StatTile icon={<ReceiptText className="size-4" />} label="Transactions" value={String(stats.totals.count)} hint="this month" />
              )}
              <StatTile
                icon={<Activity className="size-4" />}
                label="Daily average"
                value={formatMoney(stats.pace.dailyAverage)}
                hint={`over ${stats.pace.daysElapsed} day${stats.pace.daysElapsed === 1 ? '' : 's'}`}
              />
              {isCurrent ? (
                <StatTile icon={<TrendingUp className="size-4" />} label="Projected" value={formatMoney(stats.pace.projectedExpense)} hint="spend by month end" />
              ) : (
                <StatTile icon={<TrendingUp className="size-4" />} label="Biggest day" value={formatMoney(Math.max(0, ...stats.days.map((d) => d.expense)))} hint="of spending" />
              )}
              {overall ? (
                <StatTile
                  icon={<Wallet className="size-4" />}
                  label={overall.remaining >= 0 ? 'Budget left' : 'Over budget'}
                  value={formatMoney(Math.abs(overall.remaining))}
                  hint={`${percent(overall.spent, overall.limit)}% of ${formatMoney(overall.limit)}`}
                  tone={overall.level}
                />
              ) : (
                <a
                  href={href('/budgets')}
                  className="group flex flex-col justify-between rounded-card border border-dashed border-zinc-950/15 p-4 text-sm text-zinc-500 transition-colors hover:border-brand-500/50 hover:bg-white/50 sm:p-5 dark:border-white/15 dark:text-zinc-400 dark:hover:bg-white/[0.03]"
                >
                  <span className="flex size-7 items-center justify-center rounded-lg bg-zinc-950/[0.04] dark:bg-white/[0.06]">
                    <Wallet className="size-4" aria-hidden />
                  </span>
                  <span className="mt-3">
                    <span className="block font-semibold text-zinc-800 dark:text-zinc-100">Set a budget</span>
                    <span className="text-xs group-hover:text-zinc-700 dark:group-hover:text-zinc-300">Get warned before you overspend →</span>
                  </span>
                </a>
              )}
            </div>
          </div>

          {budgetAlerts.length > 0 && (
            <BudgetAlerts alerts={budgetAlerts} categories={categories} />
          )}

          {backupDue && <BackupNudge lastBackupAt={settings.lastBackupAt} />}

          <div className="grid gap-4 xl:grid-cols-5">
            <Card className="xl:col-span-3">
              <CardHeader
                title="Daily spending"
                subtitle={stats.totals.expense > 0 ? `${formatMoney(stats.totals.expense)} in ${formatMonthLong(month)}` : 'Nothing spent this month yet'}
              />
              <div className="px-3 pt-4 pb-4 sm:px-4">
                <DailyBarChart days={stats.days} today={isCurrent ? today : undefined} height={220} />
              </div>
            </Card>

            <Card className="xl:col-span-2">
              <CardHeader
                title="Where it went"
                action={
                  <a href={href('/reports')} className="flex items-center gap-0.5 text-[13px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
                    Reports <ChevronRight className="size-4" aria-hidden />
                  </a>
                }
              />
              <CategoryBreakdown rows={stats.byCategory} categories={categories} total={stats.totals.expense} />
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Recent transactions"
              action={
                <a
                  href={href('/transactions')}
                  className="flex items-center gap-0.5 text-[13px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  See all <ChevronRight className="size-4" aria-hidden />
                </a>
              }
            />
            <RecentList transactions={stats.recent} categories={categories} onOpen={editor.openEdit} onAdd={() => editor.openNew('expense')} />
          </Card>
        </div>
      )}
    </>
  );
}

function CategoryBreakdown({
  rows,
  categories,
  total,
}: {
  rows: ReturnType<typeof totalsByCategory>;
  categories: Map<string, Category>;
  total: number;
}) {
  if (rows.length === 0) {
    return <p className="px-5 pt-3 pb-6 text-sm text-zinc-500 dark:text-zinc-400">Your spending by category shows up here.</p>;
  }
  const top = rows.slice(0, 5);
  const rest = rows.slice(5).reduce((s, r) => s + r.total, 0);
  return (
    <ul className="space-y-4 px-5 pt-5 pb-6 sm:px-6">
      {top.map((r) => {
        const c = categories.get(r.categoryId);
        return (
          <li key={r.categoryId} className="flex items-center gap-3">
            <CategoryIcon category={c} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0 truncate font-medium">{c?.name ?? 'Unknown'}</span>
                <span className="shrink-0 font-semibold tabular">{formatMoney(r.total)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-950/[0.05] dark:bg-white/[0.07]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(2, r.share * 100)}%`,
                      background: `linear-gradient(90deg, ${paletteFor(c?.color ?? 'stone').hex}b3, ${paletteFor(c?.color ?? 'stone').hex})`,
                    }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-[11px] text-zinc-400 tabular">{Math.round(r.share * 100)}%</span>
              </div>
            </div>
          </li>
        );
      })}
      {rest > 0 && (
        <li className="flex justify-between pl-11 text-xs text-zinc-500 dark:text-zinc-400">
          <span>{rows.length - 5} more categories</span>
          <span className="tabular">
            {formatMoney(rest)} · {percent(rest, total)}%
          </span>
        </li>
      )}
    </ul>
  );
}

function RecentList({
  transactions,
  categories,
  onOpen,
  onAdd,
}: {
  transactions: Transaction[];
  categories: Map<string, Category>;
  onOpen: (t: Transaction) => void;
  onAdd: () => void;
}) {
  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={<ReceiptText className="size-6" />}
        title="No transactions this month"
        action={
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={onAdd}>
            Add expense
          </Button>
        }
      >
        Anything you add for this month will appear here.
      </EmptyState>
    );
  }
  return (
    <div className="px-2 pt-3 pb-2.5 sm:px-3">
      {transactions.map((t) => (
        <TransactionRow key={t.id} tx={t} category={categories.get(t.categoryId)} onOpen={onOpen} showDate />
      ))}
    </div>
  );
}

function BudgetAlerts({ alerts, categories }: { alerts: ReturnType<typeof budgetStatuses>; categories: Map<string, Category> }) {
  return (
    <section
      aria-label="Budget check"
      className="rounded-card border border-amber-500/20 bg-gradient-to-br from-amber-50/90 to-orange-50/60 p-4 shadow-soft sm:p-5 dark:from-amber-500/[0.08] dark:to-orange-500/[0.04] dark:shadow-none"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Budget check</p>
          {alerts.map((a) => {
            const name = a.categoryId === OVERALL_BUDGET_ID ? 'Monthly budget' : (categories.get(a.categoryId)?.name ?? 'Category');
            return (
              <div key={a.categoryId}>
                <div className="flex justify-between gap-2 text-sm">
                  <span className="text-zinc-700 dark:text-zinc-300">
                    {name}{' '}
                    <span className={a.level === 'over' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'}>
                      {a.level === 'over' ? `over by ${formatMoney(-a.remaining)}` : `${formatMoney(a.remaining)} left`}
                    </span>
                  </span>
                  <span className="text-zinc-500 tabular">{percent(a.spent, a.limit)}%</span>
                </div>
                <ProgressBar ratio={a.ratio} level={a.level} label={`${name} used`} className="mt-1.5 bg-white/80 dark:bg-white/10" />
              </div>
            );
          })}
          <a href={href('/budgets')} className="inline-block text-sm font-medium text-amber-800 underline-offset-2 hover:underline dark:text-amber-300">
            Review budgets
          </a>
        </div>
      </div>
    </section>
  );
}

function BackupNudge({ lastBackupAt }: { lastBackupAt: number | null }) {
  return (
    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="flex flex-1 items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950/[0.04] text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300">
          <HardDrive className="size-[18px]" aria-hidden />
        </span>
        <div className="text-sm">
          <p className="font-semibold">{lastBackupAt ? 'Time for a fresh backup' : 'Back up your data'}</p>
          <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
            Your records live only in this browser. Clearing site data or losing this device would erase them.
          </p>
        </div>
      </div>
      <a
        href={href('/settings')}
        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_6px_16px_-8px_rgb(9_9_11/0.6)] hover:bg-zinc-800 dark:bg-white dark:text-zinc-900"
      >
        <ShieldCheck className="size-4" aria-hidden /> Back up now
      </a>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <div className="grid gap-4 xl:grid-cols-5">
        <Skeleton className="h-72 rounded-[1.625rem] xl:col-span-3" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 xl:col-span-2 xl:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-card" />
          ))}
        </div>
      </div>
      <Skeleton className="h-72 rounded-card" />
    </div>
  );
}
