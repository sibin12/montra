import { describe, expect, it } from 'vitest';
import { isValidISODate, monthRange, shiftMonth, weekRange, parseISODate } from '@/utils/dates';
import { validateTransaction, validateCategory } from '@/services/validation';
import { buildDemoTransactions } from '@/services/demoData';
import { DEFAULT_CATEGORIES } from '@/db/defaults';
import { parseRoute } from '@/hooks/useRoute';
import { detectPlatform } from '@/services/install';

describe('dates', () => {
  it('validates real calendar dates only', () => {
    expect(isValidISODate('2024-02-29')).toBe(true);
    expect(isValidISODate('2026-02-29')).toBe(false);
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('26-1-1')).toBe(false);
    expect(isValidISODate(20260101)).toBe(false);
  });
  it('computes month and week ranges in local time', () => {
    expect(monthRange('2026-02')).toEqual({ start: '2026-02-01', end: '2026-02-28' });
    expect(monthRange('2024-02').end).toBe('2024-02-29');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    // 12 Dec 2026 is a Saturday.
    expect(weekRange(parseISODate('2026-12-12'), 1)).toEqual({ start: '2026-12-07', end: '2026-12-13' });
    expect(weekRange(parseISODate('2026-12-12'), 0)).toEqual({ start: '2026-12-06', end: '2026-12-12' });
  });
});

describe('validation', () => {
  const base = { type: 'expense' as const, amount: 100, categoryId: 'cat-food', date: '2026-12-01', paymentMethod: 'upi' as const, description: '' };
  it('accepts a valid transaction', () => {
    expect(validateTransaction(base)).toEqual({});
  });
  it('flags each invalid field', () => {
    const errors = validateTransaction({ ...base, amount: -1, categoryId: '', date: 'x', description: 'x'.repeat(201) });
    expect(Object.keys(errors).sort()).toEqual(['amount', 'categoryId', 'date', 'description']);
  });
  it('requires unique, non-empty category names', () => {
    expect(validateCategory({ name: '  ', type: 'expense', icon: 'x', color: 'x' }, []).name).toBeTruthy();
    expect(validateCategory({ name: 'FOOD', type: 'expense', icon: 'x', color: 'x' }, ['food']).name).toBeTruthy();
    expect(validateCategory({ name: 'Pets', type: 'expense', icon: 'x', color: 'x' }, ['food'])).toEqual({});
  });
});

describe('demo data', () => {
  it('only uses default categories of the right type, with valid amounts', () => {
    const types = new Map(DEFAULT_CATEGORIES.map((c) => [c.id, c.type]));
    const txs = buildDemoTransactions(new Date(2026, 11, 12));
    expect(txs.length).toBeGreaterThan(100);
    for (const t of txs) {
      expect(types.get(t.categoryId)).toBe(t.type);
      expect(Number.isSafeInteger(t.amount) && t.amount > 0).toBe(true);
      expect(validateTransaction(t)).toEqual({});
    }
  });
});

describe('routing', () => {
  it('parses known paths and query strings, falling back to the dashboard', () => {
    expect(parseRoute('/reports').path).toBe('/reports');
    expect(parseRoute('/add?type=income').params.get('type')).toBe('income');
    expect(parseRoute('/nope').path).toBe('/');
  });
});

describe('install platform detection', () => {
  it('recognises iPhone, iPad (incl. iPadOS desktop mode), Android and desktop', () => {
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1', 5)).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 CriOS/131.0 Mobile/15E148 Safari/604.1', 5)).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.2 Safari/605.1.15', 5)).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.2 Safari/605.1.15', 0)).toBe('desktop');
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36', 5)).toBe('android');
    expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36', 0)).toBe('desktop');
  });
});
