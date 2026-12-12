import type { Category, Transaction } from '@/types';
import { Amount } from '@/components/ui/Amount';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { formatDayMonth } from '@/utils/dates';
import { formatMoney } from '@/utils/money';
import { PAYMENT_LABELS } from './TransactionForm';

interface TransactionRowProps {
  tx: Transaction;
  category: Category | undefined;
  onOpen: (tx: Transaction) => void;
  showDate?: boolean;
}

export function TransactionRow({ tx, category, onOpen, showDate = false }: TransactionRowProps) {
  const title = tx.description || category?.name || 'Transaction';
  const meta = [tx.description ? category?.name : null, PAYMENT_LABELS[tx.paymentMethod], showDate ? formatDayMonth(tx.date) : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <button
      type="button"
      onClick={() => onOpen(tx)}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-zinc-950/[0.03] focus-visible:bg-zinc-950/[0.03] dark:hover:bg-white/[0.05] dark:focus-visible:bg-white/[0.05]"
      aria-label={`${title}, ${tx.type} ${formatMoney(tx.amount)}. Edit`}
    >
      <CategoryIcon category={category} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium text-zinc-900 dark:text-zinc-100">{title}</span>
        <span className="block truncate text-[13px] text-zinc-500 dark:text-zinc-400">
          {meta}
          {category?.archived ? ' · archived' : ''}
        </span>
      </span>
      <Amount paise={tx.amount} type={tx.type} className="text-[15px]" />
    </button>
  );
}
