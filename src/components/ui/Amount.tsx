import type { TransactionType } from '@/types';
import { formatMoney } from '@/utils/money';
import { cn } from './cn';

/** A transaction amount: income in green with "+", expense neutral with "−". */
export function Amount({ paise, type, className }: { paise: number; type: TransactionType; className?: string }) {
  return (
    <span
      className={cn(
        'font-semibold tabular whitespace-nowrap',
        type === 'income' ? 'text-brand-700 dark:text-brand-400' : 'text-stone-900 dark:text-stone-100',
        className,
      )}
    >
      {type === 'income' ? '+' : '−'}
      {formatMoney(paise)}
    </span>
  );
}
