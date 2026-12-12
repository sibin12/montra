import type { AppSettings, Category, TransactionType } from '@/types';

interface DefaultCategory {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
}

/** Stable ids so backups and demo data can refer to default categories. */
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { id: 'cat-food', name: 'Food & Dining', type: 'expense', icon: 'utensils', color: 'orange' },
  { id: 'cat-groceries', name: 'Groceries', type: 'expense', icon: 'shopping-basket', color: 'lime' },
  { id: 'cat-transport', name: 'Transport', type: 'expense', icon: 'bus', color: 'sky' },
  { id: 'cat-fuel', name: 'Fuel', type: 'expense', icon: 'fuel', color: 'amber' },
  { id: 'cat-rent', name: 'Rent & Housing', type: 'expense', icon: 'home', color: 'indigo' },
  { id: 'cat-bills', name: 'Bills & Utilities', type: 'expense', icon: 'zap', color: 'teal' },
  { id: 'cat-shopping', name: 'Shopping', type: 'expense', icon: 'shopping-bag', color: 'pink' },
  { id: 'cat-health', name: 'Health', type: 'expense', icon: 'heart-pulse', color: 'rose' },
  { id: 'cat-entertainment', name: 'Entertainment', type: 'expense', icon: 'clapperboard', color: 'violet' },
  { id: 'cat-education', name: 'Education', type: 'expense', icon: 'graduation-cap', color: 'sky' },
  { id: 'cat-travel', name: 'Travel', type: 'expense', icon: 'plane', color: 'teal' },
  { id: 'cat-family', name: 'Family & Gifts', type: 'expense', icon: 'gift', color: 'pink' },
  { id: 'cat-subscriptions', name: 'Subscriptions', type: 'expense', icon: 'repeat', color: 'violet' },
  { id: 'cat-other-expense', name: 'Other', type: 'expense', icon: 'circle-dot', color: 'stone' },
  { id: 'cat-salary', name: 'Salary', type: 'income', icon: 'briefcase', color: 'emerald' },
  { id: 'cat-business', name: 'Business', type: 'income', icon: 'store', color: 'teal' },
  { id: 'cat-interest', name: 'Interest & Returns', type: 'income', icon: 'trending-up', color: 'lime' },
  { id: 'cat-refund', name: 'Refunds', type: 'income', icon: 'undo', color: 'sky' },
  { id: 'cat-gift-income', name: 'Gifts Received', type: 'income', icon: 'gift', color: 'pink' },
  { id: 'cat-other-income', name: 'Other Income', type: 'income', icon: 'circle-dot', color: 'stone' },
];

export function buildDefaultCategories(now = Date.now()): Category[] {
  return DEFAULT_CATEGORIES.map((c, i) => ({
    ...c,
    isDefault: true,
    archived: false,
    // Keep the listed order stable when sorting by creation time.
    createdAt: now + i,
  }));
}

export function defaultSettings(): AppSettings {
  return {
    id: 'app',
    theme: 'system',
    weekStartsOn: 1,
    budgetWarningThreshold: 0.8,
    lastBackupAt: null,
    lastExpenseCategoryId: 'cat-food',
    lastIncomeCategoryId: 'cat-salary',
    lastPaymentMethod: 'upi',
  };
}
