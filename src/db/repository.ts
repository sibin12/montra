import type {
  AppSettings,
  Budget,
  Category,
  CategoryInput,
  Transaction,
  TransactionInput,
  TransactionType,
} from '@/types';
import { newId } from '@/utils/id';
import type { DateRange } from '@/utils/dates';
import { hasErrors, validateCategory, validateTransaction, ValidationError, isValidAmount } from '@/services/validation';
import { getDb } from './database';
import { buildDefaultCategories, defaultSettings } from './defaults';

/*
 * Data-access layer. UI code never talks to Dexie directly; it calls these
 * functions (writes) or the hooks in `hooks/useData` (live reads), so all
 * validation and cross-table rules live in one place.
 */

// ── Transactions ────────────────────────────────────────────────────────────

function normaliseTransaction(input: TransactionInput): TransactionInput {
  return { ...input, description: input.description.trim() };
}

export async function addTransaction(input: TransactionInput): Promise<Transaction> {
  const clean = normaliseTransaction(input);
  const errors = validateTransaction(clean);
  if (hasErrors(errors)) throw new ValidationError(errors as Record<string, string>);
  const db = getDb();
  const now = Date.now();
  const tx: Transaction = { ...clean, id: newId(), createdAt: now, updatedAt: now };
  await db.transaction('rw', db.transactions, db.categories, db.settings, async () => {
    const category = await db.categories.get(clean.categoryId);
    if (!category) throw new ValidationError({ categoryId: 'That category no longer exists' });
    if (category.type !== clean.type) throw new ValidationError({ categoryId: 'Category does not match the type' });
    await db.transactions.add(tx);
    await rememberChoices(clean);
  });
  return tx;
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<Transaction> {
  const clean = normaliseTransaction(input);
  const errors = validateTransaction(clean);
  if (hasErrors(errors)) throw new ValidationError(errors as Record<string, string>);
  const db = getDb();
  return db.transaction('rw', db.transactions, db.categories, async () => {
    const existing = await db.transactions.get(id);
    if (!existing) throw new Error('This transaction no longer exists');
    const category = await db.categories.get(clean.categoryId);
    if (!category) throw new ValidationError({ categoryId: 'That category no longer exists' });
    if (category.type !== clean.type) throw new ValidationError({ categoryId: 'Category does not match the type' });
    const updated: Transaction = { ...existing, ...clean, updatedAt: Date.now() };
    await db.transactions.put(updated);
    return updated;
  });
}

export async function deleteTransaction(id: string): Promise<Transaction | undefined> {
  const db = getDb();
  const existing = await db.transactions.get(id);
  await db.transactions.delete(id);
  return existing;
}

/** Puts back a transaction removed with `deleteTransaction` (used by "Undo"). */
export async function restoreTransaction(tx: Transaction): Promise<void> {
  await getDb().transactions.put(tx);
}

export function getTransactionsInRange(range: DateRange): Promise<Transaction[]> {
  return getDb().transactions.where('date').between(range.start, range.end, true, true).toArray();
}

export function getAllTransactions(): Promise<Transaction[]> {
  return getDb().transactions.orderBy('date').toArray();
}

async function rememberChoices(input: TransactionInput): Promise<void> {
  const db = getDb();
  const patch: Partial<AppSettings> = { lastPaymentMethod: input.paymentMethod };
  if (input.type === 'expense') patch.lastExpenseCategoryId = input.categoryId;
  else patch.lastIncomeCategoryId = input.categoryId;
  await db.settings.update('app', patch);
}

// ── Categories ──────────────────────────────────────────────────────────────

export async function addCategory(input: CategoryInput): Promise<Category> {
  const db = getDb();
  const existing = await db.categories.where('type').equals(input.type).toArray();
  const errors = validateCategory(input, existing.map((c) => c.name));
  if (hasErrors(errors)) throw new ValidationError(errors as Record<string, string>);
  const category: Category = {
    id: newId(),
    name: input.name.trim(),
    type: input.type,
    icon: input.icon,
    color: input.color,
    isDefault: false,
    archived: false,
    createdAt: Date.now(),
  };
  await db.categories.add(category);
  return category;
}

export async function updateCategory(id: string, input: Omit<CategoryInput, 'type'>): Promise<void> {
  const db = getDb();
  const current = await db.categories.get(id);
  if (!current) throw new Error('This category no longer exists');
  const siblings = await db.categories.where('type').equals(current.type).toArray();
  const errors = validateCategory(
    { ...input, type: current.type },
    siblings.filter((c) => c.id !== id).map((c) => c.name),
  );
  if (hasErrors(errors)) throw new ValidationError(errors as Record<string, string>);
  await db.categories.update(id, { name: input.name.trim(), icon: input.icon, color: input.color });
}

export async function setCategoryArchived(id: string, archived: boolean): Promise<void> {
  await getDb().categories.update(id, { archived });
}

export async function countTransactionsInCategory(id: string): Promise<number> {
  return getDb().transactions.where('categoryId').equals(id).count();
}

/**
 * Deletes a category only when no transaction uses it, so history never
 * loses its labels. Used categories should be archived instead.
 */
export async function deleteCategory(id: string): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.categories, db.transactions, db.budgets, async () => {
    const used = await db.transactions.where('categoryId').equals(id).count();
    if (used > 0) {
      throw new Error(`${used} transaction${used === 1 ? ' uses' : 's use'} this category. Archive it instead.`);
    }
    await db.budgets.where('categoryId').equals(id).delete();
    await db.categories.delete(id);
  });
}

export function categoriesOfType(categories: Category[], type: TransactionType, includeArchived = false): Category[] {
  return categories.filter((c) => c.type === type && (includeArchived || !c.archived));
}

// ── Budgets ─────────────────────────────────────────────────────────────────

/** Sets (or clears, when amount is null) the monthly budget for a category or overall. */
export async function setBudget(categoryId: string, amount: number | null): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.budgets, async () => {
    const existing = await db.budgets.where('categoryId').equals(categoryId).first();
    if (amount === null) {
      if (existing) await db.budgets.delete(existing.id);
      return;
    }
    if (!isValidAmount(amount)) throw new ValidationError({ amount: 'Enter a budget between ₹0.01 and ₹10 crore' });
    const budget: Budget = { id: existing?.id ?? newId(), categoryId, amount, updatedAt: Date.now() };
    await db.budgets.put(budget);
  });
}

// ── Settings ────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<AppSettings> {
  const db = getDb();
  return (await db.settings.get('app')) ?? defaultSettings();
}

export async function updateSettings(patch: Partial<Omit<AppSettings, 'id'>>): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.settings, async () => {
    const current = (await db.settings.get('app')) ?? defaultSettings();
    await db.settings.put({ ...current, ...patch, id: 'app' });
  });
}

// ── Whole-database operations ───────────────────────────────────────────────

/** Makes sure settings and default categories exist (e.g. after a partial restore). */
export async function ensureDefaults(): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.settings, db.categories, async () => {
    if (!(await db.settings.get('app'))) await db.settings.add(defaultSettings());
    if ((await db.categories.count()) === 0) await db.categories.bulkAdd(buildDefaultCategories());
  });
}

/** Deletes every record and puts back the defaults, atomically. */
export async function clearAllData(): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.transactions, db.categories, db.budgets, db.settings, async () => {
    await Promise.all([db.transactions.clear(), db.categories.clear(), db.budgets.clear(), db.settings.clear()]);
    await db.categories.bulkAdd(buildDefaultCategories());
    await db.settings.add(defaultSettings());
  });
}
