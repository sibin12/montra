/**
 * Money helpers. All amounts are integer paise; conversion to and from text
 * is done with string arithmetic so no floating-point rounding can creep in.
 */

/** ₹10 crore — a generous ceiling that keeps every sum far inside Number.MAX_SAFE_INTEGER. */
export const MAX_AMOUNT_PAISE = 10_000_000_000;

export type ParseAmountResult =
  | { ok: true; paise: number }
  | { ok: false; error: string };

/**
 * Parse user input such as "250", "1,250.5", "₹ 99.99" into paise.
 * Rejects negatives, more than two decimals, zero and absurdly large values.
 */
export function parseAmount(input: string): ParseAmountResult {
  const cleaned = input.replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '');
  if (cleaned === '') return { ok: false, error: 'Enter an amount' };
  if (cleaned.startsWith('-')) return { ok: false, error: 'Amount must be positive' };
  const match = /^(\d*)(?:\.(\d*))?$/.exec(cleaned);
  if (!match) return { ok: false, error: 'Use numbers only, e.g. 250 or 99.50' };
  const whole = match[1] ?? '';
  const fraction = match[2] ?? '';
  if (whole === '' && fraction === '') return { ok: false, error: 'Enter an amount' };
  if (fraction.length > 2) return { ok: false, error: 'Use at most 2 decimal places' };
  if (whole.length > 12) return { ok: false, error: 'That amount is too large' };
  const paise = Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0') || '0');
  if (paise <= 0) return { ok: false, error: 'Amount must be more than zero' };
  if (paise > MAX_AMOUNT_PAISE) return { ok: false, error: 'Amount must be ₹10 crore or less' };
  return { ok: true, paise };
}

/** Paise → plain decimal string for inputs and CSV, e.g. 12345 → "123.45", 500 → "5". */
export function paiseToInput(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(paise));
  const rupees = Math.floor(abs / 100);
  const rest = abs % 100;
  return rest === 0 ? `${sign}${rupees}` : `${sign}${rupees}.${String(rest).padStart(2, '0')}`;
}

/** Paise → fixed two-decimal string, e.g. 500 → "5.00". Used in CSV exports. */
export function paiseToDecimal(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(paise));
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

const groupFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export interface FormatOptions {
  /** Show "+"/"−" signs. */
  signed?: boolean;
  /** Always show paise, even when zero. */
  showPaise?: boolean;
  /** Compact Indian notation: 1.2L, 3.4Cr, 12K. */
  compact?: boolean;
}

/** Format paise as Indian rupees with lakh/crore grouping: 123456789 → "₹12,34,567.89". */
export function formatMoney(paise: number, opts: FormatOptions = {}): string {
  const negative = paise < 0;
  const abs = Math.abs(Math.trunc(paise));
  let body: string;
  if (opts.compact && abs >= 100_000) {
    body = compactRupees(abs);
  } else {
    const rupees = Math.floor(abs / 100);
    const rest = abs % 100;
    body = groupFormatter.format(rupees);
    if (rest !== 0 || opts.showPaise) body += `.${String(rest).padStart(2, '0')}`;
  }
  const sign = negative ? '−' : opts.signed && abs > 0 ? '+' : '';
  return `${sign}₹${body}`;
}

function compactRupees(absPaise: number): string {
  const rupees = absPaise / 100;
  const units: Array<[number, string]> = [
    [10_000_000, 'Cr'],
    [100_000, 'L'],
    [1_000, 'K'],
  ];
  for (const [size, label] of units) {
    if (rupees >= size) {
      const value = rupees / size;
      const text = value >= 100 ? value.toFixed(0) : value.toFixed(1).replace(/\.0$/, '');
      return `${text}${label}`;
    }
  }
  return groupFormatter.format(Math.floor(rupees));
}

/** Integer percentage of part/whole, safe for zero. */
export function percent(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.round((part / whole) * 100);
}
