/**
 * Core domain types.
 *
 * Money is always stored as an integer number of paise (1 rupee = 100 paise)
 * so sums never suffer from floating-point drift. Dates are stored as local
 * calendar days in `yyyy-MM-dd` form: a transaction belongs to a day, not to
 * an instant, and string dates sort and range-query correctly in IndexedDB.
 */

export type TransactionType = 'income' | 'expense';

export const PAYMENT_METHODS = ['cash', 'upi', 'card', 'bank', 'other'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** `yyyy-MM-dd` local calendar date. */
export type ISODate = string;
/** `yyyy-MM` local calendar month. */
export type MonthKey = string;

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Positive integer, in paise. The sign comes from `type`. */
  amount: number;
  categoryId: string;
  date: ISODate;
  paymentMethod: PaymentMethod;
  description: string;
  createdAt: number;
  updatedAt: number;
}

export type TransactionInput = Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>;

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  /** Key into the icon registry in `components/ui/CategoryIcon`. */
  icon: string;
  /** Key into the colour palette in `utils/palette`. */
  color: string;
  isDefault: boolean;
  /** Archived categories are hidden from pickers but still label old transactions. */
  archived: boolean;
  createdAt: number;
}

export type CategoryInput = Pick<Category, 'name' | 'type' | 'icon' | 'color'>;

/** Id used for the overall monthly budget (IndexedDB cannot index `null`). */
export const OVERALL_BUDGET_ID = '__overall__';

/**
 * A monthly spending limit. Budgets repeat every month until changed, so the
 * user sets them once. `categoryId` is either an expense category id or
 * `OVERALL_BUDGET_ID`.
 */
export interface Budget {
  id: string;
  categoryId: string;
  /** Positive integer, in paise. */
  amount: number;
  updatedAt: number;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface AppSettings {
  id: 'app';
  theme: ThemePreference;
  /** 0 = Sunday, 1 = Monday. */
  weekStartsOn: 0 | 1;
  /** Fraction of a budget (0–1) at which a "close to limit" warning shows. */
  budgetWarningThreshold: number;
  lastBackupAt: number | null;
  /** Remembered so quick entry can preselect them. */
  lastExpenseCategoryId: string | null;
  lastIncomeCategoryId: string | null;
  lastPaymentMethod: PaymentMethod;
}

export interface BackupFile {
  app: 'montra';
  formatVersion: number;
  exportedAt: string;
  data: {
    transactions: Transaction[];
    categories: Category[];
    budgets: Budget[];
    settings: AppSettings | null;
  };
}
