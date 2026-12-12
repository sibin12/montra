import { useMemo, useState } from 'react';
import { Download, Plus, ReceiptText, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import type { Category, Transaction } from '@/types';
import { useCategories, useCategoryMap, useTransactionsInRange } from '@/hooks/useData';
import { useMonth } from '@/hooks/useMonth';
import { applyQuery, DEFAULT_QUERY, isDefaultQuery, type TransactionQuery } from '@/services/transactionQuery';
import { groupByDay, sumTotals } from '@/services/calculations';
import { csvFileName, transactionsToCsv } from '@/services/backup';
import { downloadText } from '@/utils/download';
import { formatDayHeading, formatMonthLong, monthRange, formatDateShort, type DateRange } from '@/utils/dates';
import { formatMoney } from '@/utils/money';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { PageHeader } from '@/components/layout/PageHeader';
import { MonthSwitcher } from '@/components/layout/MonthSwitcher';
import { cn } from '@/components/ui/cn';
import { TransactionRow } from './TransactionRow';
import { useTransactionEditor } from './TransactionEditor';

const SORT_OPTIONS: Array<{ value: TransactionQuery['sort']; label: string }> = [
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc', label: 'Oldest first' },
  { value: 'amount-desc', label: 'Highest amount' },
  { value: 'amount-asc', label: 'Lowest amount' },
];

export function HistoryPage() {
  const { month } = useMonth();
  const [query, setQuery] = useState<TransactionQuery>(DEFAULT_QUERY);
  const [showFilters, setShowFilters] = useState(false);
  const categories = useCategories();
  const categoryMap = useCategoryMap();
  const editor = useTransactionEditor();
  const toast = useToast();

  const customRange = query.from !== '' || query.to !== '';
  const range: DateRange = useMemo(
    () => (customRange ? { start: query.from || '0000-01-01', end: query.to || '9999-12-31' } : monthRange(month)),
    [customRange, query.from, query.to, month],
  );
  const inRange = useTransactionsInRange(range);

  const results = useMemo(
    () => (inRange && categoryMap ? applyQuery(inRange, query, categoryMap) : undefined),
    [inRange, categoryMap, query],
  );
  const totals = useMemo(() => (results ? sumTotals(results) : null), [results]);
  const groupedByDay = query.sort === 'date-desc' || query.sort === 'date-asc';
  const groups = useMemo(() => {
    if (!results || !groupedByDay) return null;
    const g = groupByDay(results);
    return query.sort === 'date-asc' ? g.reverse() : g;
  }, [results, groupedByDay, query.sort]);

  const update = (patch: Partial<TransactionQuery>) => setQuery((q) => ({ ...q, ...patch }));
  const activeFilterCount =
    (query.type !== 'all' ? 1 : 0) + (query.categoryId !== 'all' ? 1 : 0) + (customRange ? 1 : 0) + (query.sort !== 'date-desc' ? 1 : 0);

  const periodLabel = customRange
    ? query.from && query.to
      ? `${formatDateShort(query.from)} – ${formatDateShort(query.to)}`
      : query.from
        ? `From ${formatDateShort(query.from)}`
        : `Until ${formatDateShort(query.to)}`
    : formatMonthLong(month);

  function exportCsv() {
    if (!results || !categories) return;
    downloadText(transactionsToCsv(results, categories), csvFileName(), 'text/csv;charset=utf-8');
    toast({ message: `Exported ${results.length} transaction${results.length === 1 ? '' : 's'} as CSV` });
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        actions={
          customRange ? (
            <Button size="sm" variant="ghost" icon={<X className="size-4" />} onClick={() => update({ from: '', to: '' })}>
              Back to monthly view
            </Button>
          ) : (
            <MonthSwitcher />
          )
        }
      />

      <div className="mb-4 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-zinc-400" aria-hidden />
          <TextInput
            type="search"
            aria-label="Search transactions"
            placeholder="Search notes or categories"
            value={query.search}
            onChange={(e) => update({ search: e.target.value })}
            className="pl-10"
          />
        </div>
        <Button
          size="lg"
          className="h-11"
          aria-expanded={showFilters}
          aria-controls="history-filters"
          icon={<SlidersHorizontal className="size-4" />}
          onClick={() => setShowFilters((v) => !v)}
        >
          <span className="hidden sm:inline">Filters</span>
          {activeFilterCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-zinc-900 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </div>

      {showFilters && categories && (
        <Card id="history-filters" className="mb-4 animate-fade-in p-4">
          <FilterPanel query={query} categories={categories} onChange={update} onReset={() => setQuery(DEFAULT_QUERY)} />
        </Card>
      )}

      {totals && (
        <div className="mb-4 grid grid-cols-3 gap-2 text-center sm:max-w-lg">
          <Total label="Income" value={totals.income} className="text-brand-700 dark:text-brand-400" />
          <Total label="Expenses" value={totals.expense} />
          <Total label="Net" value={totals.balance} className={totals.balance < 0 ? 'text-rose-600 dark:text-rose-400' : ''} />
        </div>
      )}

      {!results || !categoryMap ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-14 rounded-xl" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <Card>
          {inRange && inRange.length > 0 ? (
            <EmptyState
              icon={<SearchX className="size-6" />}
              title="No matches"
              action={<Button onClick={() => setQuery((q) => ({ ...DEFAULT_QUERY, from: q.from, to: q.to }))}>Clear search and filters</Button>}
            >
              Nothing in {periodLabel} matches your search or filters.
            </EmptyState>
          ) : (
            <EmptyState
              icon={<ReceiptText className="size-6" />}
              title={`Nothing recorded for ${periodLabel}`}
              action={
                <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => editor.openNew('expense')}>
                  Add transaction
                </Button>
              }
            >
              Use the month arrows to look at other months, or add a transaction.
            </EmptyState>
          )}
        </Card>
      ) : (
        <>
          <div className="mb-2 flex items-center justify-between px-1 text-sm text-zinc-500 dark:text-zinc-400">
            <span>
              {results.length} transaction{results.length === 1 ? '' : 's'}
              {!isDefaultQuery(query) && ' match'}
            </span>
            <button type="button" onClick={exportCsv} className="flex items-center gap-1.5 rounded-lg px-2 py-1 font-medium hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100">
              <Download className="size-4" aria-hidden /> CSV
            </button>
          </div>
          {groups ? (
            <div className="space-y-4">
              {groups.map((g) => (
                <section key={g.date} aria-label={formatDayHeading(g.date)}>
                  <div className="mb-1 flex items-baseline justify-between px-3 text-[13px]">
                    <h2 className="font-semibold text-zinc-700 dark:text-zinc-300">{formatDayHeading(g.date)}</h2>
                    <span className="text-zinc-500 tabular dark:text-zinc-400">
                      {g.expense > 0 && <>−{formatMoney(g.expense)}</>}
                      {g.expense > 0 && g.income > 0 && ' · '}
                      {g.income > 0 && <span className="text-brand-700 dark:text-brand-400">+{formatMoney(g.income)}</span>}
                    </span>
                  </div>
                  <Card className="p-1.5">
                    {g.transactions.map((t) => (
                      <TransactionRow key={t.id} tx={t} category={categoryMap.get(t.categoryId)} onOpen={editor.openEdit} />
                    ))}
                  </Card>
                </section>
              ))}
            </div>
          ) : (
            <Card className="p-1.5">
              {results.map((t: Transaction) => (
                <TransactionRow key={t.id} tx={t} category={categoryMap.get(t.categoryId)} onOpen={editor.openEdit} showDate />
              ))}
            </Card>
          )}
        </>
      )}
    </>
  );
}

function Total({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <div className="rounded-2xl border border-zinc-950/[0.05] bg-white/80 px-2 py-3 shadow-soft dark:border-white/[0.06] dark:bg-zinc-900/60 dark:shadow-none">
      <p className="text-[11px] font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">{label}</p>
      <p className={cn('mt-0.5 text-[15px] font-semibold tabular', className)}>{formatMoney(value)}</p>
    </div>
  );
}

function FilterPanel({
  query,
  categories,
  onChange,
  onReset,
}: {
  query: TransactionQuery;
  categories: Category[];
  onChange: (patch: Partial<TransactionQuery>) => void;
  onReset: () => void;
}) {
  const visible = categories
    .filter((c) => query.type === 'all' || c.type === query.type)
    .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
  const rangeError = query.from && query.to && query.from > query.to ? 'Start date is after end date' : undefined;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2 lg:col-span-4">
        <span className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">Type</span>
        <Segmented
          label="Type"
          value={query.type}
          onChange={(type) => {
            const cat = categories.find((c) => c.id === query.categoryId);
            onChange({ type, categoryId: cat && type !== 'all' && cat.type !== type ? 'all' : query.categoryId });
          }}
          options={[
            { value: 'all', label: 'All' },
            { value: 'expense', label: 'Expenses' },
            { value: 'income', label: 'Income' },
          ]}
        />
      </div>
      <Field label="Category">
        {(p) => (
          <Select {...p} value={query.categoryId} onChange={(e) => onChange({ categoryId: e.target.value })}>
            <option value="all">All categories</option>
            {visible.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {query.type === 'all' ? ` (${c.type})` : ''}
                {c.archived ? ' — archived' : ''}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Sort by">
        {(p) => (
          <Select {...p} value={query.sort} onChange={(e) => onChange({ sort: e.target.value as TransactionQuery['sort'] })}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="From" hint="Leave both dates empty for the monthly view" error={rangeError}>
        {(p) => <TextInput {...p} type="date" value={query.from} max={query.to || undefined} onChange={(e) => onChange({ from: e.target.value })} />}
      </Field>
      <Field label="To">
        {(p) => <TextInput {...p} type="date" value={query.to} min={query.from || undefined} onChange={(e) => onChange({ to: e.target.value })} />}
      </Field>
      <div className="sm:col-span-2 lg:col-span-4">
        <Button size="sm" variant="ghost" onClick={onReset}>
          Reset all filters
        </Button>
      </div>
    </div>
  );
}
