import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { getDb } from '@/db/database';
import { defaultSettings } from '@/db/defaults';
import type { AppSettings, Budget, Category, Transaction } from '@/types';
import type { DateRange } from '@/utils/dates';

/*
 * Live, read-only views of the database. Each hook re-renders automatically
 * when the underlying tables change (in this tab or another one). A value of
 * `undefined` means "still loading".
 */

export function useSettings(): AppSettings | undefined {
  return useLiveQuery(async () => (await getDb().settings.get('app')) ?? defaultSettings(), []);
}

export function useCategories(): Category[] | undefined {
  return useLiveQuery(() => getDb().categories.orderBy('name').toArray(), []);
}

export function useCategoryMap(): Map<string, Category> | undefined {
  const categories = useCategories();
  return useMemo(() => (categories ? new Map(categories.map((c) => [c.id, c])) : undefined), [categories]);
}

export function useTransactionsInRange(range: DateRange | null): Transaction[] | undefined {
  const start = range?.start ?? '';
  const end = range?.end ?? '';
  return useLiveQuery(
    () => (start && end ? getDb().transactions.where('date').between(start, end, true, true).toArray() : []),
    [start, end],
  );
}

export function useAllTransactions(): Transaction[] | undefined {
  return useLiveQuery(() => getDb().transactions.orderBy('date').toArray(), []);
}

export function useTransactionCount(): number | undefined {
  return useLiveQuery(() => getDb().transactions.count(), []);
}

export function useTransaction(id: string | null): Transaction | null | undefined {
  return useLiveQuery(async () => (id ? ((await getDb().transactions.get(id)) ?? null) : null), [id]);
}

export function useBudgets(): Budget[] | undefined {
  return useLiveQuery(() => getDb().budgets.toArray(), []);
}
