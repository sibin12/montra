import type { AppSettings, BackupFile, Budget, Category, Transaction } from '@/types';
import { PAYMENT_METHODS } from '@/types';
import { getDb } from '@/db/database';
import { buildDefaultCategories, defaultSettings } from '@/db/defaults';
import { isValidISODate, formatDateShort, toISODate } from '@/utils/dates';
import { paiseToDecimal } from '@/utils/money';
import { isPaymentMethod, isValidAmount, DESCRIPTION_MAX, CATEGORY_NAME_MAX } from './validation';
import { compareNewestFirst } from './calculations';

/*
 * Backup format. Bump BACKUP_FORMAT_VERSION when the shape changes and teach
 * `migrateBackup` to upgrade older files, so old backups always restore.
 */
export const BACKUP_FORMAT_VERSION = 1;

export async function createBackup(): Promise<BackupFile> {
  const db = getDb();
  return db.transaction('r', db.transactions, db.categories, db.budgets, db.settings, async () => ({
    app: 'montra' as const,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      transactions: await db.transactions.orderBy('date').toArray(),
      categories: await db.categories.toArray(),
      budgets: await db.budgets.toArray(),
      settings: (await db.settings.get('app')) ?? null,
    },
  }));
}

export interface BackupSummary {
  exportedAt: string;
  transactions: number;
  categories: number;
  budgets: number;
  firstDate: string | null;
  lastDate: string | null;
}

export type ParseBackupResult = { ok: true; backup: BackupFile; summary: BackupSummary } | { ok: false; error: string };

type UnknownRecord = Record<string, unknown>;

function isRecord(v: unknown): v is UnknownRecord {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}

function isTimestamp(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function parseCategory(v: unknown, i: number): Category | string {
  if (!isRecord(v)) return `Category ${i + 1} is not an object`;
  if (!isNonEmptyString(v.id)) return `Category ${i + 1} has no id`;
  if (!isNonEmptyString(v.name) || v.name.length > CATEGORY_NAME_MAX * 2) return `Category ${i + 1} has an invalid name`;
  if (v.type !== 'income' && v.type !== 'expense') return `Category "${v.name}" has an invalid type`;
  return {
    id: v.id,
    name: v.name,
    type: v.type,
    icon: typeof v.icon === 'string' ? v.icon : 'circle-dot',
    color: typeof v.color === 'string' ? v.color : 'stone',
    isDefault: v.isDefault === true,
    archived: v.archived === true,
    createdAt: isTimestamp(v.createdAt) ? v.createdAt : Date.now(),
  };
}

function parseTransaction(v: unknown, i: number, categories: Map<string, Category>): Transaction | string {
  const label = `Transaction ${i + 1}`;
  if (!isRecord(v)) return `${label} is not an object`;
  if (!isNonEmptyString(v.id)) return `${label} has no id`;
  if (v.type !== 'income' && v.type !== 'expense') return `${label} has an invalid type`;
  if (!isValidAmount(v.amount)) return `${label} has an invalid amount (expected whole paise)`;
  if (!isNonEmptyString(v.categoryId) || !categories.has(v.categoryId)) return `${label} refers to a missing category`;
  if (categories.get(v.categoryId)?.type !== v.type) return `${label} has a category of the wrong type`;
  if (!isValidISODate(v.date)) return `${label} has an invalid date`;
  const description = typeof v.description === 'string' ? v.description : '';
  if (description.length > DESCRIPTION_MAX) return `${label} has a description that is too long`;
  const now = Date.now();
  return {
    id: v.id,
    type: v.type,
    amount: v.amount,
    categoryId: v.categoryId,
    date: v.date,
    paymentMethod: isPaymentMethod(v.paymentMethod) ? v.paymentMethod : 'other',
    description,
    createdAt: isTimestamp(v.createdAt) ? v.createdAt : now,
    updatedAt: isTimestamp(v.updatedAt) ? v.updatedAt : now,
  };
}

function parseBudget(v: unknown, i: number, categories: Map<string, Category>): Budget | string {
  if (!isRecord(v)) return `Budget ${i + 1} is not an object`;
  if (!isNonEmptyString(v.id) || !isNonEmptyString(v.categoryId)) return `Budget ${i + 1} is incomplete`;
  if (v.categoryId !== '__overall__' && !categories.has(v.categoryId)) return `Budget ${i + 1} refers to a missing category`;
  if (!isValidAmount(v.amount)) return `Budget ${i + 1} has an invalid amount`;
  return { id: v.id, categoryId: v.categoryId, amount: v.amount, updatedAt: isTimestamp(v.updatedAt) ? v.updatedAt : Date.now() };
}

function parseSettings(v: unknown): AppSettings {
  const base = defaultSettings();
  if (!isRecord(v)) return base;
  return {
    ...base,
    theme: v.theme === 'light' || v.theme === 'dark' || v.theme === 'system' ? v.theme : base.theme,
    weekStartsOn: v.weekStartsOn === 0 || v.weekStartsOn === 1 ? v.weekStartsOn : base.weekStartsOn,
    budgetWarningThreshold:
      typeof v.budgetWarningThreshold === 'number' && v.budgetWarningThreshold > 0 && v.budgetWarningThreshold < 1
        ? v.budgetWarningThreshold
        : base.budgetWarningThreshold,
    lastBackupAt: isTimestamp(v.lastBackupAt) ? v.lastBackupAt : null,
    lastExpenseCategoryId: typeof v.lastExpenseCategoryId === 'string' ? v.lastExpenseCategoryId : base.lastExpenseCategoryId,
    lastIncomeCategoryId: typeof v.lastIncomeCategoryId === 'string' ? v.lastIncomeCategoryId : base.lastIncomeCategoryId,
    lastPaymentMethod: isPaymentMethod(v.lastPaymentMethod) ? v.lastPaymentMethod : base.lastPaymentMethod,
  };
}

/** Upgrades older backup files to the current shape. (Only v1 exists so far.) */
function migrateBackup(raw: UnknownRecord): UnknownRecord {
  return raw;
}

function collect<T>(items: unknown, parse: (v: unknown, i: number) => T | string, kind: string): T[] | string {
  if (items === undefined) return [];
  if (!Array.isArray(items)) return `The ${kind} list is not valid`;
  const out: T[] = [];
  const ids = new Set<string>();
  for (let i = 0; i < items.length; i++) {
    const parsed = parse(items[i], i);
    if (typeof parsed === 'string') return parsed;
    const id = (parsed as { id: string }).id;
    if (ids.has(id)) return `The backup contains duplicate ${kind} ids`;
    ids.add(id);
    out.push(parsed);
  }
  return out;
}

/** Parses and fully validates a backup file's text. Nothing is written. */
export function parseBackup(text: string): ParseBackupResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  // 'kharcha' and 'kanakku' were earlier names of the app; accept their backups too.
  if (!isRecord(raw) || !['montra', 'kanakku', 'kharcha'].includes(String(raw.app)) || !isRecord(raw.data)) {
    return { ok: false, error: 'This is not a Montra backup file.' };
  }
  if (typeof raw.formatVersion !== 'number' || raw.formatVersion > BACKUP_FORMAT_VERSION) {
    return { ok: false, error: 'This backup was made by a newer version of Montra. Update the app and try again.' };
  }
  const migrated = migrateBackup(raw);
  const data = migrated.data as UnknownRecord;

  const categoriesResult = collect(data.categories, parseCategory, 'category');
  if (typeof categoriesResult === 'string') return { ok: false, error: categoriesResult };
  // A backup with no categories still restores against the defaults.
  const categories = categoriesResult.length > 0 ? categoriesResult : buildDefaultCategories();
  const byId = new Map(categories.map((c) => [c.id, c]));

  const transactions = collect(data.transactions, (v, i) => parseTransaction(v, i, byId), 'transaction');
  if (typeof transactions === 'string') return { ok: false, error: transactions };
  const budgets = collect(data.budgets, (v, i) => parseBudget(v, i, byId), 'budget');
  if (typeof budgets === 'string') return { ok: false, error: budgets };
  const budgetCategories = new Set<string>();
  for (const b of budgets) {
    if (budgetCategories.has(b.categoryId)) return { ok: false, error: 'The backup has two budgets for the same category.' };
    budgetCategories.add(b.categoryId);
  }

  const backup: BackupFile = {
    app: 'montra',
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: typeof migrated.exportedAt === 'string' ? migrated.exportedAt : '',
    data: { transactions, categories, budgets, settings: parseSettings(data.settings) },
  };
  const dates = transactions.map((t) => t.date).sort();
  return {
    ok: true,
    backup,
    summary: {
      exportedAt: backup.exportedAt,
      transactions: transactions.length,
      categories: categories.length,
      budgets: budgets.length,
      firstDate: dates[0] ?? null,
      lastDate: dates[dates.length - 1] ?? null,
    },
  };
}

/** Replaces everything in the database with the backup, in one atomic transaction. */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.transactions, db.categories, db.budgets, db.settings, async () => {
    await Promise.all([db.transactions.clear(), db.categories.clear(), db.budgets.clear(), db.settings.clear()]);
    await db.categories.bulkAdd(backup.data.categories);
    await db.transactions.bulkAdd(backup.data.transactions);
    await db.budgets.bulkAdd(backup.data.budgets);
    await db.settings.add(backup.data.settings ?? defaultSettings());
  });
}

// ── CSV ─────────────────────────────────────────────────────────────────────

const PAYMENT_LABELS: Record<(typeof PAYMENT_METHODS)[number], string> = {
  cash: 'Cash',
  upi: 'UPI',
  card: 'Card',
  bank: 'Bank',
  other: 'Other',
};

/**
 * Quotes a CSV cell. Free-text cells (`text: true`) also defuse spreadsheet
 * formula injection (=, +, -, @ at the start); numeric cells we generate are left
 * as they are so spreadsheets still read them as numbers.
 */
export function csvCell(value: string, text = true): string {
  let v = value;
  if (text && /^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  if (/[",\n\r]/.test(v)) v = `"${v.replace(/"/g, '""')}"`;
  return v;
}

export function transactionsToCsv(transactions: readonly Transaction[], categories: readonly Category[]): string {
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const header = ['Date', 'Type', 'Category', 'Amount (INR)', 'Signed amount (INR)', 'Payment method', 'Description'];
  const rows = [...transactions].sort((a, b) => -compareNewestFirst(a, b)).map((t) =>
    [
      csvCell(t.date, false),
      csvCell(t.type === 'income' ? 'Income' : 'Expense', false),
      csvCell(names.get(t.categoryId) ?? 'Unknown'),
      csvCell(paiseToDecimal(t.amount), false),
      csvCell(paiseToDecimal(t.type === 'income' ? t.amount : -t.amount), false),
      csvCell(PAYMENT_LABELS[t.paymentMethod], false),
      csvCell(t.description),
    ].join(','),
  );
  // Excel needs the byte-order mark to read UTF-8 (₹, non-Latin descriptions) correctly.
  const BOM = '\uFEFF';
  return BOM + [header.map((h) => csvCell(h, false)).join(','), ...rows].join('\r\n') + '\r\n';
}

export function backupFileName(date = new Date()): string {
  return `montra-backup-${toISODate(date)}.json`;
}

export function csvFileName(date = new Date()): string {
  return `montra-transactions-${toISODate(date)}.csv`;
}

export function describeSummary(s: BackupSummary): string {
  const span = s.firstDate && s.lastDate ? ` from ${formatDateShort(s.firstDate)} to ${formatDateShort(s.lastDate)}` : '';
  return `${s.transactions} transaction${s.transactions === 1 ? '' : 's'}${span}, ${s.categories} categories and ${s.budgets} budget${s.budgets === 1 ? '' : 's'}`;
}
