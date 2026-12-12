import type { Category, ISODate, Transaction, TransactionType } from '@/types';
import { compareNewestFirst } from './calculations';

/** Filters and sort order for the transaction history screen. */
export interface TransactionQuery {
  search: string;
  type: TransactionType | 'all';
  categoryId: string | 'all';
  from: ISODate | '';
  to: ISODate | '';
  sort: 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';
}

export const DEFAULT_QUERY: TransactionQuery = {
  search: '',
  type: 'all',
  categoryId: 'all',
  from: '',
  to: '',
  sort: 'date-desc',
};

export function isDefaultQuery(q: TransactionQuery): boolean {
  return (
    q.search.trim() === '' && q.type === 'all' && q.categoryId === 'all' && q.from === '' && q.to === '' && q.sort === DEFAULT_QUERY.sort
  );
}

/** Applies search, filters and sorting. Search matches the description and the category name. */
export function applyQuery(
  transactions: readonly Transaction[],
  query: TransactionQuery,
  categoriesById: ReadonlyMap<string, Category>,
): Transaction[] {
  const needle = query.search.trim().toLowerCase();
  const filtered = transactions.filter((t) => {
    if (query.type !== 'all' && t.type !== query.type) return false;
    if (query.categoryId !== 'all' && t.categoryId !== query.categoryId) return false;
    if (query.from && t.date < query.from) return false;
    if (query.to && t.date > query.to) return false;
    if (needle) {
      const categoryName = categoriesById.get(t.categoryId)?.name.toLowerCase() ?? '';
      if (!t.description.toLowerCase().includes(needle) && !categoryName.includes(needle)) return false;
    }
    return true;
  });
  const sorted = [...filtered];
  switch (query.sort) {
    case 'date-desc':
      sorted.sort(compareNewestFirst);
      break;
    case 'date-asc':
      sorted.sort((a, b) => -compareNewestFirst(a, b));
      break;
    case 'amount-desc':
      sorted.sort((a, b) => b.amount - a.amount || compareNewestFirst(a, b));
      break;
    case 'amount-asc':
      sorted.sort((a, b) => a.amount - b.amount || compareNewestFirst(a, b));
      break;
  }
  return sorted;
}
