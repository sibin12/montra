import Dexie, { type EntityTable } from 'dexie';
import type { AppSettings, Budget, Category, Transaction } from '@/types';
import { buildDefaultCategories, defaultSettings } from './defaults';

export const DB_NAME = 'montra';
export const DEMO_DB_NAME = 'montra-demo';
const DEMO_FLAG = 'montra:demo';

export class MontraDB extends Dexie {
  transactions!: EntityTable<Transaction, 'id'>;
  categories!: EntityTable<Category, 'id'>;
  budgets!: EntityTable<Budget, 'id'>;
  settings!: EntityTable<AppSettings, 'id'>;

  constructor(name: string) {
    super(name);

    /*
     * Schema history. Never edit a published version: add a new
     * `this.version(n)` block with the changed stores and an `.upgrade()`
     * that rewrites existing rows. Dexie runs every pending upgrade in order
     * inside one transaction, so a failed migration leaves data untouched.
     *
     * v1 — initial schema.
     *   transactions: by date (month ranges), type, category, and
     *                 [type+date] for "expenses this month" queries.
     */
    this.version(1).stores({
      transactions: 'id, date, type, categoryId, [type+date], createdAt',
      categories: 'id, type, name',
      budgets: 'id, &categoryId',
      settings: 'id',
    });

    // First open of a brand-new database: add default categories and settings.
    this.on('populate', (tx) => {
      void tx.table('categories').bulkAdd(buildDefaultCategories());
      void tx.table('settings').add(defaultSettings());
    });
  }
}

/** Demo mode uses a separate database so sample data can never mix with real records. */
export function isDemoMode(): boolean {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DEMO_FLAG) === '1';
  } catch {
    return false;
  }
}

export function setDemoMode(on: boolean): void {
  if (on) sessionStorage.setItem(DEMO_FLAG, '1');
  else sessionStorage.removeItem(DEMO_FLAG);
}

let instance: MontraDB | null = null;

/** Switches to the demo store and reloads. */
export function enterDemo(): void {
  setDemoMode(true);
  window.location.hash = '#/';
  window.location.reload();
}

/** Deletes the demo store, switches back to the real one and reloads. */
export async function exitDemo(): Promise<void> {
  instance?.close();
  instance = null;
  setDemoMode(false);
  try {
    await Dexie.delete(DEMO_DB_NAME);
  } finally {
    window.location.hash = '#/';
    window.location.reload();
  }
}

export function getDb(): MontraDB {
  if (!instance) instance = new MontraDB(isDemoMode() ? DEMO_DB_NAME : DB_NAME);
  return instance;
}

/** Test hook: point the data layer at a fresh database. */
export function setDatabaseForTests(db: MontraDB): void {
  instance = db;
}
