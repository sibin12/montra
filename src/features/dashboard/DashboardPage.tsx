import { useMemo } from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, ChevronRight, HardDrive, Plus, ReceiptText, ShieldCheck } from 'lucide-react';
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
import { cn } from '@/components/ui/cn';
import { WelcomeCard } from './WelcomeCard';

const BACKUP_NUDGE_DAYS = 30;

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
      <PageHeader title="Dashboard" actions={<MonthSwitcher />} />

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-5">
          <SummaryCards totals={stats.totals} />

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {isCurrent && <MiniStat label="Spent today" value={formatMoney(stats.pace.spentToday)} />}
            <MiniStat label="Daily average" value={formatMoney(stats.pace.dailyAverage)} hint={`over ${stats.pace.daysElapsed} day${stats.pace.daysElapsed === 1 ? '' : 's'}`} />
            {isCurrent && (
              <MiniStat label="Projected spend" value={formatMoney(stats.pace.projectedExpense)} hint="by month end" />
            )}
            {overall ? (
              <MiniStat
                label={overall.remaining >= 0 ? 'Budget left' : 'Over budget'}
                value={formatMoney(Math.abs(overall.remaining))}
                hint={`${percent(overall.spent, overall.limit)}% of ${formatMoney(overall.limit)} used`}
                tone={overall.level}
              />
            ) : (
              <a
                href={href('/budgets')}
                className="flex flex-col justify-center rounded-2xl border border-dashed border-stone-300 p-4 text-sm text-stone-500 transition-colors hover:border-stone-400 hover:text-stone-800 dark:border-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
              >
                <span className="font-medium">Set a monthly budget</span>
                <span className="mt-0.5 text-xs">Get warned before you overspend →</span>
              </a>
            )}
            {!isCurrent && <MiniStat label="Transactions" value={String(stats.totals.count)} hint="this month" />}
          </div>

          {budgetAlerts.length > 0 && (
            <BudgetAlerts alerts={budgetAlerts} categories={categories} />
          )}

          {backupDue && <BackupNudge lastBackupAt={settings.lastBackupAt} />}

          <div className="grid gap-5 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader
                title="Daily spending"
                subtitle={stats.totals.expense > 0 ? `${formatMoney(stats.totals.expense)} in ${formatMonthLong(month)}` : 'Nothing spent this month yet'}
              />
              <div className="px-2 pt-3 pb-3 sm:px-3">
                <DailyBarChart days={stats.days} today={isCurrent ? today : undefined} height={210} />
              </div>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader
                title="Where it went"
                action={
                  <a href={href('/reports')} className="text-sm font-medium text-stone-500 hover:text-stone-900 dark:hover:text-stone-100">
                    Reports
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
                  className="flex items-center gap-0.5 text-sm font-medium text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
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

function SummaryCards({ totals }: { totals: { income: number; expense: number; balance: number } }) {
  const negative = totals.balance < 0;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Card className="col-span-2 p-5 sm:order-last sm:col-span-1">
        <p className="text-sm font-medium text-stone-500 dark:text-stone-400">Balance</p>
        <p
          className={cn(
            'mt-1.5 text-3xl font-semibold tracking-tight tabular',
            negative ? 'text-rose-600 dark:text-rose-400' : 'text-stone-900 dark:text-stone-50',
          )}
        >
          {formatMoney(totals.balance)}
        </p>
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          {totals.income > 0
            ? negative
              ? 'Spent more than earned this month'
              : `${percent(totals.balance, totals.income)}% of income left`
            : 'Income minus expenses'}
        </p>
      </Card>
      <Card className="p-4 sm:p-5">
        <p className="flex items-center gap-1.5 text-sm font-medium text-stone-500 dark:text-stone-400">
          <ArrowDownLeft className="size-4 text-brand-600 dark:text-brand-400" aria-hidden /> Income
        </p>
        <p className="mt-1.5 text-xl font-semibold tracking-tight tabular text-brand-700 sm:text-2xl dark:text-brand-400">{formatMoney(totals.income)}</p>
      </Card>
      <Card className="p-4 sm:p-5">
        <p className="flex items-center gap-1.5 text-sm font-medium text-stone-500 dark:text-stone-400">
          <ArrowUpRight className="size-4" aria-hidden /> Expenses
        </p>
        <p className="mt-1.5 text-xl font-semibold tracking-tight tabular sm:text-2xl">{formatMoney(totals.expense)}</p>
      </Card>
    </div>
  );
}

function MiniStat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: 'ok' | 'warning' | 'over' }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-stone-500 dark:text-stone-400">{label}</p>
      <p
        className={cn(
          'mt-1 text-lg font-semibold tracking-tight tabular',
          tone === 'over' && 'text-rose-600 dark:text-rose-400',
          tone === 'warning' && 'text-amber-600 dark:text-amber-400',
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 truncate text-xs text-stone-400 dark:text-stone-500">{hint}</p>}
    </Card>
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
    return <p className="px-5 pt-3 pb-6 text-sm text-stone-500 dark:text-stone-400">Your spending by category shows up here.</p>;
  }
  const top = rows.slice(0, 5);
  const rest = rows.slice(5).reduce((s, r) => s + r.total, 0);
  return (
    <ul className="space-y-3.5 px-5 pt-4 pb-5">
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
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(2, r.share * 100)}%`, background: paletteFor(c?.color ?? 'stone').hex }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-[11px] text-stone-400 tabular">{Math.round(r.share * 100)}%</span>
              </div>
            </div>
          </li>
        );
      })}
      {rest > 0 && (
        <li className="flex justify-between pl-11 text-xs text-stone-500 dark:text-stone-400">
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
    <div className="px-2 pt-2 pb-2">
      {transactions.map((t) => (
        <TransactionRow key={t.id} tx={t} category={categories.get(t.categoryId)} onOpen={onOpen} showDate />
      ))}
    </div>
  );
}

function BudgetAlerts({ alerts, categories }: { alerts: ReturnType<typeof budgetStatuses>; categories: Map<string, Category> }) {
  return (
    <Card className="border-amber-200 bg-amber-50/60 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Budget check</p>
          {alerts.map((a) => {
            const name = a.categoryId === OVERALL_BUDGET_ID ? 'Monthly budget' : (categories.get(a.categoryId)?.name ?? 'Category');
            return (
              <div key={a.categoryId}>
                <div className="flex justify-between gap-2 text-sm">
                  <span className="text-stone-700 dark:text-stone-300">
                    {name}{' '}
                    <span className={a.level === 'over' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'}>
                      {a.level === 'over' ? `over by ${formatMoney(-a.remaining)}` : `${formatMoney(a.remaining)} left`}
                    </span>
                  </span>
                  <span className="text-stone-500 tabular">{percent(a.spent, a.limit)}%</span>
                </div>
                <ProgressBar ratio={a.ratio} level={a.level} label={`${name} used`} className="mt-1.5 bg-white dark:bg-stone-800" />
              </div>
            );
          })}
          <a href={href('/budgets')} className="inline-block text-sm font-medium text-amber-800 underline-offset-2 hover:underline dark:text-amber-300">
            Review budgets
          </a>
        </div>
      </div>
    </Card>
  );
}

function BackupNudge({ lastBackupAt }: { lastBackupAt: number | null }) {
  return (
    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="flex flex-1 items-start gap-3">
        <HardDrive className="mt-0.5 size-5 shrink-0 text-stone-500" aria-hidden />
        <div className="text-sm">
          <p className="font-semibold">{lastBackupAt ? 'Time for a fresh backup' : 'Back up your data'}</p>
          <p className="mt-0.5 text-stone-500 dark:text-stone-400">
            Your records live only in this browser. Clearing site data or losing this device would erase them.
          </p>
        </div>
      </div>
      <a
        href={href('/settings')}
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-3 text-sm font-medium text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900"
      >
        <ShieldCheck className="size-4" aria-hidden /> Back up now
      </a>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading">
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}
