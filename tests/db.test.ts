import { beforeEach, describe, expect, it } from 'vitest';
import { MontraDB, setDatabaseForTests } from '@/db/database';
import {
  addCategory,
  addTransaction,
  clearAllData,
  deleteCategory,
  deleteTransaction,
  getSettings,
  getTransactionsInRange,
  restoreTransaction,
  setBudget,
  setCategoryArchived,
  updateTransaction,
} from '@/db/repository';
import { createBackup, csvCell, parseBackup, restoreBackup, transactionsToCsv } from '@/services/backup';
import { ValidationError } from '@/services/validation';
import { OVERALL_BUDGET_ID, type TransactionInput } from '@/types';

let db: MontraDB;
let n = 0;

beforeEach(async () => {
  n += 1;
  db = new MontraDB(`test-${n}`);
  setDatabaseForTests(db);
  await db.open();
});

const expense = (over: Partial<TransactionInput> = {}): TransactionInput => ({
  type: 'expense',
  amount: 25_000,
  categoryId: 'cat-food',
  date: '2026-12-05',
  paymentMethod: 'upi',
  description: 'Dinner',
  ...over,
});

describe('database setup', () => {
  it('seeds default categories and settings on first open', async () => {
    expect(await db.categories.count()).toBeGreaterThan(10);
    const settings = await getSettings();
    expect(settings.theme).toBe('system');
  });
});

describe('transactions', () => {
  it('adds, queries by range, updates and deletes', async () => {
    const a = await addTransaction(expense());
    await addTransaction(expense({ date: '2026-11-30', amount: 100 }));
    const dec = await getTransactionsInRange({ start: '2026-12-01', end: '2026-12-31' });
    expect(dec.map((t) => t.id)).toEqual([a.id]);

    const updated = await updateTransaction(a.id, expense({ amount: 30_000, description: '  Dinner out ' }));
    expect(updated.amount).toBe(30_000);
    expect(updated.description).toBe('Dinner out');
    expect(updated.createdAt).toBe(a.createdAt);

    const removed = await deleteTransaction(a.id);
    expect(await db.transactions.get(a.id)).toBeUndefined();
    await restoreTransaction(removed!);
    expect(await db.transactions.get(a.id)).toBeDefined();
  });

  it('remembers the last category and payment method for quick entry', async () => {
    await addTransaction(expense({ categoryId: 'cat-transport', paymentMethod: 'cash' }));
    const s = await getSettings();
    expect(s.lastExpenseCategoryId).toBe('cat-transport');
    expect(s.lastPaymentMethod).toBe('cash');
  });

  it('rejects invalid input and mismatched categories', async () => {
    await expect(addTransaction(expense({ amount: 0 }))).rejects.toBeInstanceOf(ValidationError);
    await expect(addTransaction(expense({ amount: 12.5 }))).rejects.toBeInstanceOf(ValidationError);
    await expect(addTransaction(expense({ date: '2026-02-30' }))).rejects.toBeInstanceOf(ValidationError);
    await expect(addTransaction(expense({ categoryId: 'cat-salary' }))).rejects.toBeInstanceOf(ValidationError);
    await expect(addTransaction(expense({ categoryId: 'missing' }))).rejects.toBeInstanceOf(ValidationError);
    expect(await db.transactions.count()).toBe(0);
  });
});

describe('categories', () => {
  it('creates custom categories and blocks duplicate names', async () => {
    const pets = await addCategory({ name: 'Pets', type: 'expense', icon: 'paw-print', color: 'amber' });
    expect(pets.isDefault).toBe(false);
    await expect(addCategory({ name: ' pets ', type: 'expense', icon: 'x', color: 'amber' })).rejects.toBeInstanceOf(ValidationError);
  });

  it('refuses to delete a used category but allows archiving', async () => {
    await addTransaction(expense());
    await expect(deleteCategory('cat-food')).rejects.toThrow(/Archive it instead/);
    await setCategoryArchived('cat-food', true);
    expect((await db.categories.get('cat-food'))?.archived).toBe(true);
  });

  it('deletes an unused category together with its budget', async () => {
    await setBudget('cat-travel', 50_000);
    await deleteCategory('cat-travel');
    expect(await db.categories.get('cat-travel')).toBeUndefined();
    expect(await db.budgets.count()).toBe(0);
  });
});

describe('budgets', () => {
  it('upserts one budget per category and clears with null', async () => {
    await setBudget(OVERALL_BUDGET_ID, 1_000_000);
    await setBudget(OVERALL_BUDGET_ID, 2_000_000);
    expect(await db.budgets.count()).toBe(1);
    expect((await db.budgets.toArray())[0]?.amount).toBe(2_000_000);
    await setBudget(OVERALL_BUDGET_ID, null);
    expect(await db.budgets.count()).toBe(0);
  });
});

describe('backup and restore', () => {
  it('round-trips every record through JSON', async () => {
    await addCategory({ name: 'Pets', type: 'expense', icon: 'paw-print', color: 'amber' });
    await addTransaction(expense());
    await addTransaction(expense({ type: 'income', categoryId: 'cat-salary', amount: 5_000_000 }));
    await setBudget(OVERALL_BUDGET_ID, 2_000_000);
    const backup = await createBackup();
    const text = JSON.stringify(backup);

    await clearAllData();
    expect(await db.transactions.count()).toBe(0);

    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.summary.transactions).toBe(2);
    await restoreBackup(parsed.backup);
    expect(await db.transactions.count()).toBe(2);
    expect(await db.budgets.count()).toBe(1);
    expect(await db.categories.where('name').equals('Pets').count()).toBe(1);
  });

  it('rejects malformed or foreign files without touching data', async () => {
    await addTransaction(expense());
    expect(parseBackup('not json').ok).toBe(false);
    expect(parseBackup('{"hello":1}').ok).toBe(false);
    const bad = await createBackup();
    bad.data.transactions[0]!.amount = 12.5;
    expect(parseBackup(JSON.stringify(bad))).toMatchObject({ ok: false });
    const future = { ...(await createBackup()), formatVersion: 99 };
    expect(parseBackup(JSON.stringify(future))).toMatchObject({ ok: false });
    const orphan = await createBackup();
    orphan.data.transactions[0]!.categoryId = 'gone';
    expect(parseBackup(JSON.stringify(orphan))).toMatchObject({ ok: false });
    expect(await db.transactions.count()).toBe(1);
  });

  it('accepts backups saved under the app\'s earlier names', async () => {
    await addTransaction(expense());
    const backup = await createBackup();
    for (const app of ['kharcha', 'kanakku']) {
      expect(parseBackup(JSON.stringify({ ...backup, app })).ok).toBe(true);
    }
    expect(parseBackup(JSON.stringify({ ...backup, app: 'other' })).ok).toBe(false);
  });

  it('restores atomically: a failing restore keeps the old data', async () => {
    await addTransaction(expense());
    const backup = await createBackup();
    // Duplicate ids make bulkAdd fail half-way through.
    backup.data.transactions.push({ ...backup.data.transactions[0]! });
    await expect(restoreBackup(backup)).rejects.toBeTruthy();
    expect(await db.transactions.count()).toBe(1);
    expect(await db.categories.count()).toBeGreaterThan(0);
  });
});

describe('CSV export', () => {
  it('escapes quotes, commas, newlines and formula prefixes', () => {
    expect(csvCell('plain')).toBe('plain');
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('-5')).toBe("'-5");
    expect(csvCell('-5', false)).toBe('-5');
  });

  it('writes exact decimal amounts and category names', async () => {
    await addTransaction(expense({ amount: 12_345, description: 'Lunch, with "team"' }));
    const csv = transactionsToCsv(await db.transactions.toArray(), await db.categories.toArray());
    const lines = csv.replace('\uFEFF', '').trim().split('\r\n');
    expect(lines[0]).toBe('Date,Type,Category,Amount (INR),Signed amount (INR),Payment method,Description');
    expect(lines[1]).toBe(`2026-12-05,Expense,Food & Dining,123.45,-123.45,UPI,"Lunch, with ""team"""`);
  });
});
