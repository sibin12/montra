import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Pencil, Plus, Target, Wallet } from 'lucide-react';
import { OVERALL_BUDGET_ID, type Category } from '@/types';
import { useBudgets, useCategories, useSettings, useTransactionsInRange } from '@/hooks/useData';
import { useMonth } from '@/hooks/useMonth';
import { setBudget } from '@/db/repository';
import { budgetStatuses, totalsByCategory, type BudgetStatus } from '@/services/calculations';
import { ValidationError } from '@/services/validation';
import { monthRange, parseISODate, todayISO } from '@/utils/dates';
import { formatMoney, paiseToInput, parseAmount, percent } from '@/utils/money';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button, IconButton } from '@/components/ui/Button';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { Sheet } from '@/components/ui/Sheet';
import { ProgressBar } from '@/components/ui/Progress';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { PageHeader } from '@/components/layout/PageHeader';
import { MonthSwitcher } from '@/components/layout/MonthSwitcher';
import { cn } from '@/components/ui/cn';

const LEVEL_TEXT: Record<BudgetStatus['level'], string> = {
  ok: 'text-zinc-500 dark:text-zinc-400',
  warning: 'text-amber-700 dark:text-amber-400',
  over: 'text-rose-600 dark:text-rose-400',
};

interface EditorTarget {
  /** Category id, OVERALL_BUDGET_ID, or null to pick a category. */
  categoryId: string | null;
  current: number | null;
}

export function BudgetsPage() {
  const { month, isCurrent } = useMonth();
  const range = useMemo(() => monthRange(month), [month]);
  const transactions = useTransactionsInRange(range);
  const budgets = useBudgets();
  const categories = useCategories();
  const settings = useSettings();
  const [editing, setEditing] = useState<EditorTarget | null>(null);

  const data = useMemo(() => {
    if (!transactions || !budgets || !categories || !settings) return null;
    const statuses = budgetStatuses(budgets, transactions, settings.budgetWarningThreshold);
    const overall = statuses.find((s) => s.categoryId === OVERALL_BUDGET_ID) ?? null;
    const byCategory = statuses
      .filter((s) => s.categoryId !== OVERALL_BUDGET_ID)
      .sort((a, b) => b.ratio - a.ratio);
    const budgeted = new Set(byCategory.map((s) => s.categoryId));
    const unbudgeted = totalsByCategory(transactions, 'expense').filter((t) => !budgeted.has(t.categoryId));
    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const sumOfCategoryLimits = byCategory.reduce((s, b) => s + b.limit, 0);
    return { overall, byCategory, unbudgeted, categoryMap, sumOfCategoryLimits };
  }, [transactions, budgets, categories, settings]);

  // Days left including today, for a "per day" allowance in the current month.
  const daysLeft = isCurrent ? parseISODate(range.end).getDate() - parseISODate(todayISO()).getDate() + 1 : 0;

  return (
    <>
      <PageHeader
        title="Budgets"
        description="Monthly limits repeat every month until you change them."
        actions={<MonthSwitcher />}
      />

      {!data ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-5">
          {data.overall ? (
            <Card className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Monthly budget</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight tabular">
                    {formatMoney(Math.abs(data.overall.remaining))}
                    <span className={cn('ml-2 text-base font-medium', LEVEL_TEXT[data.overall.level])}>
                      {data.overall.remaining >= 0 ? 'left' : 'over'}
                    </span>
                  </p>
                </div>
                <IconButton
                  label="Edit monthly budget"
                  onClick={() => setEditing({ categoryId: OVERALL_BUDGET_ID, current: data.overall?.limit ?? null })}
                >
                  <Pencil className="size-4" />
                </IconButton>
              </div>
              <ProgressBar ratio={data.overall.ratio} level={data.overall.level} label="Monthly budget used" className="mt-4 h-2.5" />
              <div className="mt-2.5 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-zinc-500 dark:text-zinc-400">
                <span>
                  <span className="font-medium text-zinc-800 tabular dark:text-zinc-200">{formatMoney(data.overall.spent)}</span> spent of{' '}
                  {formatMoney(data.overall.limit)} ({percent(data.overall.spent, data.overall.limit)}%)
                </span>
                {isCurrent && data.overall.remaining > 0 && daysLeft > 0 && (
                  <span>
                    About <span className="font-medium text-zinc-800 tabular dark:text-zinc-200">{formatMoney(Math.floor(data.overall.remaining / daysLeft / 100) * 100)}</span>{' '}
                    a day for {daysLeft} day{daysLeft === 1 ? '' : 's'}
                  </span>
                )}
              </div>
              {data.sumOfCategoryLimits > data.overall.limit && (
                <p className="mt-3 rounded-lg bg-zinc-950/[0.03] px-3 py-2 text-xs text-zinc-500 dark:bg-black/20 dark:text-zinc-400">
                  Your category budgets add up to {formatMoney(data.sumOfCategoryLimits)}, more than the monthly budget.
                </p>
              )}
            </Card>
          ) : (
            <Card>
              <EmptyState
                icon={<Wallet className="size-6" />}
                title="Set a monthly budget"
                action={
                  <Button variant="primary" onClick={() => setEditing({ categoryId: OVERALL_BUDGET_ID, current: null })}>
                    Set monthly budget
                  </Button>
                }
              >
                One limit for all your spending. You will see a warning at {Math.round((settings?.budgetWarningThreshold ?? 0.8) * 100)}% and when you go over.
              </EmptyState>
            </Card>
          )}

          <Card>
            <CardHeader
              title="Category budgets"
              subtitle="Limits for the categories you want to watch"
              action={
                <Button size="sm" icon={<Plus className="size-4" />} onClick={() => setEditing({ categoryId: null, current: null })}>
                  Add
                </Button>
              }
            />
            {data.byCategory.length === 0 ? (
              <EmptyState icon={<Target className="size-6" />} title="No category budgets yet" className="py-10">
                For example, cap Food &amp; Dining at ₹8,000 a month.
              </EmptyState>
            ) : (
              <ul className="divide-y divide-zinc-950/[0.05] px-5 pt-2 pb-2 dark:divide-white/[0.06]">
                {data.byCategory.map((s) => {
                  const c = data.categoryMap.get(s.categoryId);
                  return (
                    <li key={s.categoryId} className="flex items-center gap-3 py-3.5">
                      <CategoryIcon category={c} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-medium">{c?.name ?? 'Unknown'}</span>
                          <span className={cn('text-xs font-medium whitespace-nowrap tabular', LEVEL_TEXT[s.level])}>
                            {s.remaining >= 0 ? `${formatMoney(s.remaining)} left` : `${formatMoney(-s.remaining)} over`}
                          </span>
                        </div>
                        <ProgressBar ratio={s.ratio} level={s.level} label={`${c?.name ?? 'Category'} budget used`} className="mt-2" />
                        <p className="mt-1.5 text-xs text-zinc-500 tabular dark:text-zinc-400">
                          {formatMoney(s.spent)} of {formatMoney(s.limit)}
                        </p>
                      </div>
                      <IconButton
                        size="sm"
                        label={`Edit ${c?.name ?? ''} budget`}
                        onClick={() => setEditing({ categoryId: s.categoryId, current: s.limit })}
                      >
                        <Pencil className="size-4" />
                      </IconButton>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {data.unbudgeted.length > 0 && (
            <Card>
              <CardHeader title="Spending without a budget" subtitle="This month, in categories you are not tracking" />
              <ul className="px-5 pt-2 pb-3">
                {data.unbudgeted.slice(0, 6).map((u) => {
                  const c = data.categoryMap.get(u.categoryId);
                  return (
                    <li key={u.categoryId} className="flex items-center gap-3 py-2">
                      <CategoryIcon category={c} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-sm">{c?.name ?? 'Unknown'}</span>
                      <span className="text-sm font-medium tabular">{formatMoney(u.total)}</span>
                      <Button size="sm" variant="ghost" onClick={() => setEditing({ categoryId: u.categoryId, current: null })}>
                        Set budget
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </div>
      )}

      <BudgetEditor
        target={editing}
        categories={categories ?? []}
        budgetedIds={new Set(budgets?.map((b) => b.categoryId) ?? [])}
        onClose={() => setEditing(null)}
      />
    </>
  );
}

function BudgetEditor({
  target,
  categories,
  budgetedIds,
  onClose,
}: {
  target: EditorTarget | null;
  categories: Category[];
  budgetedIds: Set<string>;
  onClose: () => void;
}) {
  const open = target !== null;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        target?.categoryId === OVERALL_BUDGET_ID
          ? 'Monthly budget'
          : target?.current !== null && target?.current !== undefined
            ? 'Edit category budget'
            : 'Category budget'
      }
    >
      {target && <BudgetForm key={`${target.categoryId}-${target.current}`} target={target} categories={categories} budgetedIds={budgetedIds} onDone={onClose} />}
    </Sheet>
  );
}

function BudgetForm({
  target,
  categories,
  budgetedIds,
  onDone,
}: {
  target: EditorTarget;
  categories: Category[];
  budgetedIds: Set<string>;
  onDone: () => void;
}) {
  const choosable = categories
    .filter((c) => c.type === 'expense' && !c.archived && (!budgetedIds.has(c.id) || c.id === target.categoryId))
    .sort((a, b) => a.name.localeCompare(b.name));
  const [categoryId, setCategoryId] = useState(target.categoryId ?? choosable[0]?.id ?? '');
  const [amount, setAmount] = useState(target.current !== null ? paiseToInput(target.current) : '');
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const isOverall = target.categoryId === OVERALL_BUDGET_ID;
  const existing = target.current !== null;

  async function save(e: FormEvent) {
    e.preventDefault();
    const parsed = parseAmount(amount);
    if (!parsed.ok) {
      setError(parsed.error);
      inputRef.current?.focus();
      return;
    }
    if (!categoryId) {
      setError('Choose a category');
      return;
    }
    setSaving(true);
    try {
      await setBudget(categoryId, parsed.paise);
      toast({ message: 'Budget saved' });
      onDone();
    } catch (err) {
      setError(err instanceof ValidationError ? err.message : 'Could not save the budget.');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setSaving(true);
    try {
      await setBudget(categoryId, null);
      toast({ message: 'Budget removed' });
      onDone();
    } finally {
      setSaving(false);
    }
  }

  if (!isOverall && choosable.length === 0) {
    return <p className="pb-2 text-sm text-zinc-500">Every expense category already has a budget.</p>;
  }

  return (
    <form onSubmit={save} noValidate className="space-y-5">
      {!isOverall && target.categoryId === null && (
        <Field label="Category">
          {(p) => (
            <Select {...p} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {choosable.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
      {!isOverall && target.categoryId !== null && (
        <div className="flex items-center gap-3">
          <CategoryIcon category={categories.find((c) => c.id === categoryId)} />
          <span className="font-medium">{categories.find((c) => c.id === categoryId)?.name}</span>
        </div>
      )}
      <Field label="Limit per month (₹)" error={error} hint={isOverall ? 'Covers all your expenses each month.' : undefined}>
        {(p) => (
          <TextInput
            {...p}
            ref={inputRef}
            data-autofocus
            inputMode="decimal"
            placeholder="e.g. 30000"
            value={amount}
            invalid={Boolean(error)}
            onChange={(e) => {
              setAmount(e.target.value);
              setError(undefined);
            }}
            className="text-lg font-semibold tabular"
          />
        )}
      </Field>
      <div className="flex gap-2">
        {existing && (
          <Button variant="danger-ghost" size="lg" onClick={() => void remove()} disabled={saving}>
            Remove
          </Button>
        )}
        <Button type="submit" variant="primary" size="lg" className="min-w-0 flex-1" loading={saving}>
          Save budget
        </Button>
      </div>
    </form>
  );
}
