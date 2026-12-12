import { addDays, subMonths, startOfMonth } from 'date-fns';
import type { Budget, PaymentMethod, Transaction } from '@/types';
import { OVERALL_BUDGET_ID } from '@/types';
import { getDb, isDemoMode } from '@/db/database';
import { toISODate } from '@/utils/dates';
import { newId } from '@/utils/id';

/*
 * Sample data for the clearly labelled demo mode only. It is written to the
 * separate demo database, never to the user's real one.
 */

interface Template {
  categoryId: string;
  description: string;
  min: number;
  max: number;
  method: PaymentMethod;
  /** Probability of occurring on any given day. */
  daily: number;
}

const DAILY: Template[] = [
  { categoryId: 'cat-food', description: 'Lunch', min: 120, max: 320, method: 'upi', daily: 0.55 },
  { categoryId: 'cat-food', description: 'Chai & snacks', min: 30, max: 90, method: 'cash', daily: 0.5 },
  { categoryId: 'cat-transport', description: 'Metro', min: 30, max: 60, method: 'upi', daily: 0.45 },
  { categoryId: 'cat-transport', description: 'Auto rickshaw', min: 80, max: 220, method: 'cash', daily: 0.2 },
  { categoryId: 'cat-groceries', description: 'Vegetables & fruit', min: 150, max: 600, method: 'upi', daily: 0.22 },
  { categoryId: 'cat-food', description: 'Dinner out', min: 450, max: 1600, method: 'card', daily: 0.08 },
  { categoryId: 'cat-shopping', description: 'Online order', min: 400, max: 2800, method: 'card', daily: 0.06 },
  { categoryId: 'cat-entertainment', description: 'Movie tickets', min: 300, max: 900, method: 'upi', daily: 0.04 },
  { categoryId: 'cat-health', description: 'Pharmacy', min: 120, max: 700, method: 'upi', daily: 0.04 },
  { categoryId: 'cat-fuel', description: 'Petrol', min: 500, max: 1500, method: 'card', daily: 0.07 },
];

const MONTHLY: Array<Omit<Template, 'daily' | 'min' | 'max'> & { day: number; amount: number; type: 'income' | 'expense' }> = [
  { categoryId: 'cat-salary', description: 'Salary', method: 'bank', day: 1, amount: 85_000, type: 'income' },
  { categoryId: 'cat-rent', description: 'House rent', method: 'bank', day: 3, amount: 22_000, type: 'expense' },
  { categoryId: 'cat-bills', description: 'Electricity bill', method: 'upi', day: 8, amount: 1_850, type: 'expense' },
  { categoryId: 'cat-bills', description: 'Mobile & broadband', method: 'upi', day: 12, amount: 999, type: 'expense' },
  { categoryId: 'cat-subscriptions', description: 'Music & video apps', method: 'card', day: 15, amount: 648, type: 'expense' },
  { categoryId: 'cat-groceries', description: 'Monthly groceries', method: 'card', day: 6, amount: 5_400, type: 'expense' },
];

/** Small deterministic PRNG so the demo looks the same on every visit. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export function buildDemoTransactions(today = new Date()): Transaction[] {
  const rand = rng(20261212);
  const out: Transaction[] = [];
  const start = startOfMonth(subMonths(today, 5));
  const now = Date.now();
  let seq = 0;
  const push = (t: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => {
    seq += 1;
    out.push({ ...t, id: newId(), createdAt: now - 1_000_000 + seq, updatedAt: now - 1_000_000 + seq });
  };
  for (let d = start; d <= today; d = addDays(d, 1)) {
    const date = toISODate(d);
    for (const m of MONTHLY) {
      if (d.getDate() === m.day) {
        push({ type: m.type, amount: m.amount * 100, categoryId: m.categoryId, date, paymentMethod: m.method, description: m.description });
      }
    }
    for (const t of DAILY) {
      if (rand() < t.daily) {
        const rupees = Math.round(t.min + rand() * (t.max - t.min));
        push({ type: 'expense', amount: rupees * 100, categoryId: t.categoryId, date, paymentMethod: t.method, description: t.description });
      }
    }
    if (d.getDate() === 20 && rand() < 0.6) {
      push({ type: 'income', amount: Math.round(4000 + rand() * 8000) * 100, categoryId: 'cat-business', date, paymentMethod: 'upi', description: 'Freelance project' });
    }
  }
  return out;
}

export function buildDemoBudgets(): Budget[] {
  const now = Date.now();
  return [
    { id: newId(), categoryId: OVERALL_BUDGET_ID, amount: 55_000_00, updatedAt: now },
    { id: newId(), categoryId: 'cat-food', amount: 9_000_00, updatedAt: now },
    { id: newId(), categoryId: 'cat-shopping', amount: 4_000_00, updatedAt: now },
    { id: newId(), categoryId: 'cat-transport', amount: 3_500_00, updatedAt: now },
    { id: newId(), categoryId: 'cat-entertainment', amount: 1_500_00, updatedAt: now },
  ];
}

/** Fills the demo database on first use. Does nothing outside demo mode. */
export async function seedDemoIfNeeded(): Promise<void> {
  if (!isDemoMode()) return;
  const db = getDb();
  if ((await db.transactions.count()) > 0) return;
  await db.transaction('rw', db.transactions, db.budgets, async () => {
    await db.transactions.bulkAdd(buildDemoTransactions());
    await db.budgets.clear();
    await db.budgets.bulkAdd(buildDemoBudgets());
  });
}
