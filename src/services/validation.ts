import { PAYMENT_METHODS, type CategoryInput, type PaymentMethod, type TransactionInput } from '@/types';
import { MAX_AMOUNT_PAISE } from '@/utils/money';
import { isValidISODate } from '@/utils/dates';

export const DESCRIPTION_MAX = 200;
export const CATEGORY_NAME_MAX = 40;

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return typeof value === 'string' && (PAYMENT_METHODS as readonly string[]).includes(value);
}

export function isValidAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= MAX_AMOUNT_PAISE;
}

/** Validates a transaction before it is written. Returns an empty object when valid. */
export function validateTransaction(input: TransactionInput): FieldErrors<keyof TransactionInput> {
  const errors: FieldErrors<keyof TransactionInput> = {};
  if (input.type !== 'income' && input.type !== 'expense') errors.type = 'Choose income or expense';
  if (!isValidAmount(input.amount)) errors.amount = 'Enter an amount between ₹0.01 and ₹10 crore';
  if (!input.categoryId) errors.categoryId = 'Choose a category';
  if (!isValidISODate(input.date)) errors.date = 'Choose a valid date';
  if (!isPaymentMethod(input.paymentMethod)) errors.paymentMethod = 'Choose a payment method';
  if (input.description.length > DESCRIPTION_MAX) errors.description = `Keep it under ${DESCRIPTION_MAX} characters`;
  return errors;
}

export function validateCategory(input: CategoryInput, existingNames: string[]): FieldErrors<keyof CategoryInput> {
  const errors: FieldErrors<keyof CategoryInput> = {};
  const name = input.name.trim();
  if (!name) errors.name = 'Give the category a name';
  else if (name.length > CATEGORY_NAME_MAX) errors.name = `Keep it under ${CATEGORY_NAME_MAX} characters`;
  else if (existingNames.some((n) => n.trim().toLowerCase() === name.toLowerCase())) {
    errors.name = 'A category with this name already exists';
  }
  if (input.type !== 'income' && input.type !== 'expense') errors.type = 'Choose income or expense';
  return errors;
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}

export class ValidationError extends Error {
  constructor(public readonly fields: Record<string, string>) {
    super(Object.values(fields)[0] ?? 'Invalid data');
    this.name = 'ValidationError';
  }
}
