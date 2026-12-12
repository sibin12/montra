import { describe, expect, it } from 'vitest';
import { formatMoney, paiseToDecimal, paiseToInput, parseAmount } from '@/utils/money';

describe('parseAmount', () => {
  it.each([
    ['250', 25000],
    ['1,250.5', 125050],
    ['₹ 99.99', 9999],
    ['0.01', 1],
    ['.5', 50],
    ['10.', 1000],
    ['Rs. 12', 1200],
    ['0.1', 10],
    ['1234567.89', 123456789],
  ])('parses %s as %i paise', (input, paise) => {
    expect(parseAmount(input)).toEqual({ ok: true, paise });
  });

  it('avoids floating point drift', () => {
    // 0.1 + 0.2 style inputs must stay exact.
    const a = parseAmount('0.29');
    expect(a).toEqual({ ok: true, paise: 29 });
    const b = parseAmount('1.15');
    expect(b).toEqual({ ok: true, paise: 115 });
  });

  it.each(['', '  ', '0', '0.00', '-5', 'abc', '1.234', '1.2.3', '12a', '999999999999999'])('rejects %j', (input) => {
    expect(parseAmount(input).ok).toBe(false);
  });

  it('rejects amounts above ₹10 crore', () => {
    expect(parseAmount('100000000.01').ok).toBe(false);
    expect(parseAmount('100000000').ok).toBe(true);
  });
});

describe('formatting', () => {
  it('uses Indian digit grouping', () => {
    expect(formatMoney(123456789)).toBe('₹12,34,567.89');
    expect(formatMoney(10000000)).toBe('₹1,00,000');
  });
  it('shows paise only when needed unless asked', () => {
    expect(formatMoney(500)).toBe('₹5');
    expect(formatMoney(505)).toBe('₹5.05');
    expect(formatMoney(500, { showPaise: true })).toBe('₹5.00');
  });
  it('signs values', () => {
    expect(formatMoney(-2500)).toBe('−₹25');
    expect(formatMoney(2500, { signed: true })).toBe('+₹25');
    expect(formatMoney(0, { signed: true })).toBe('₹0');
  });
  it('compacts large values', () => {
    expect(formatMoney(25_000_000, { compact: true })).toBe('₹2.5L');
    expect(formatMoney(3_000_000_000, { compact: true })).toBe('₹3Cr');
    expect(formatMoney(150_000, { compact: true })).toBe('₹1.5K');
    expect(formatMoney(99_900, { compact: true })).toBe('₹999');
  });
  it('round-trips to input text', () => {
    expect(paiseToInput(12345)).toBe('123.45');
    expect(paiseToInput(500)).toBe('5');
    expect(paiseToInput(7)).toBe('0.07');
    expect(paiseToDecimal(500)).toBe('5.00');
    expect(paiseToDecimal(-1234)).toBe('-12.34');
  });
});
