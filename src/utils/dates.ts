import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  parse,
  startOfMonth,
  startOfWeek,
  isToday,
  isYesterday,
} from 'date-fns';
import type { ISODate, MonthKey } from '@/types';

/**
 * Date helpers. Transactions store local calendar days as `yyyy-MM-dd`
 * strings; everything here converts between those strings and Date objects
 * in local time, never UTC, so "today" means the user's today.
 */

export const DATE_FORMAT = 'yyyy-MM-dd';
export const MONTH_FORMAT = 'yyyy-MM';

export function toISODate(date: Date): ISODate {
  return format(date, DATE_FORMAT);
}

export function todayISO(): ISODate {
  return toISODate(new Date());
}

export function parseISODate(value: ISODate): Date {
  return parse(value, DATE_FORMAT, new Date());
}

export function isValidISODate(value: unknown): value is ISODate {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = parseISODate(value);
  return isValid(d) && toISODate(d) === value;
}

export function toMonthKey(date: Date): MonthKey {
  return format(date, MONTH_FORMAT);
}

export function currentMonthKey(): MonthKey {
  return toMonthKey(new Date());
}

export function monthKeyToDate(key: MonthKey): Date {
  return parse(key, MONTH_FORMAT, new Date());
}

export function shiftMonth(key: MonthKey, delta: number): MonthKey {
  return toMonthKey(addMonths(monthKeyToDate(key), delta));
}

export interface DateRange {
  start: ISODate;
  end: ISODate;
}

export function monthRange(key: MonthKey): DateRange {
  const d = monthKeyToDate(key);
  return { start: toISODate(startOfMonth(d)), end: toISODate(endOfMonth(d)) };
}

export function weekRange(anyDay: Date, weekStartsOn: 0 | 1): DateRange {
  return {
    start: toISODate(startOfWeek(anyDay, { weekStartsOn })),
    end: toISODate(endOfWeek(anyDay, { weekStartsOn })),
  };
}

export function daysInRange(range: DateRange): ISODate[] {
  return eachDayOfInterval({ start: parseISODate(range.start), end: parseISODate(range.end) }).map(toISODate);
}

/** "December 2026" */
export function formatMonthLong(key: MonthKey): string {
  return format(monthKeyToDate(key), 'MMMM yyyy');
}

/** "Dec" */
export function formatMonthShort(key: MonthKey): string {
  return format(monthKeyToDate(key), 'MMM');
}

/** "Today", "Yesterday" or "Mon, 7 Dec". Adds the year when it is not this year. */
export function formatDayHeading(value: ISODate): string {
  const d = parseISODate(value);
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return format(d, sameYear ? 'EEE, d MMM' : 'EEE, d MMM yyyy');
}

/** "7 Dec 2026" */
export function formatDateShort(value: ISODate): string {
  return format(parseISODate(value), 'd MMM yyyy');
}

/** "7 Dec" */
export function formatDayMonth(value: ISODate): string {
  return format(parseISODate(value), 'd MMM');
}
