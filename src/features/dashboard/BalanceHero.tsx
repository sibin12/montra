import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import type { Totals } from '@/services/calculations';
import { formatMoney, percent } from '@/utils/money';
import { Card } from '@/components/ui/Card';
import { cn } from '@/components/ui/cn';

/** The month's headline: balance, income/expense split and how much of income was spent. */
export function BalanceHero({ totals, periodLabel, className }: { totals: Totals; periodLabel: string; className?: string }) {
  const negative = totals.balance < 0;
  const spentShare = totals.income > 0 ? Math.min(totals.expense / totals.income, 1) : totals.expense > 0 ? 1 : 0;
  const savedPct = totals.income > 0 ? percent(Math.max(totals.balance, 0), totals.income) : null;

  return (
    <Card variant="ink" className={cn('relative overflow-hidden p-6 sm:p-7', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-white/60">Balance · {periodLabel}</p>
          <p
            className={cn(
              'mt-2 text-[40px] leading-none font-semibold tracking-[-0.04em] tabular sm:text-[46px]',
              negative ? 'text-rose-300' : 'text-white',
            )}
          >
            {formatMoney(totals.balance)}
          </p>
          <p className="mt-2.5 text-[13px] text-white/55">
            {totals.income === 0 && totals.expense === 0
              ? 'Nothing recorded yet'
              : negative
                ? 'You spent more than you earned'
                : 'Income minus expenses'}
          </p>
        </div>
        {savedPct !== null && (
          <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.08] px-3 py-1 text-xs font-semibold text-white/90 backdrop-blur">
            {savedPct}% saved
          </span>
        )}
      </div>

      <div className="mt-6">
        <div className="flex justify-between text-xs text-white/55">
          <span>Spent</span>
          <span className="tabular">{totals.income > 0 ? `${percent(totals.expense, totals.income)}% of income` : '—'}</span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-label="Share of income spent"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(spentShare * 100)}
        >
          <div
            className={cn('h-full rounded-full transition-[width] duration-700 ease-out', negative ? 'bg-gradient-to-r from-rose-400 to-pink-400' : 'bg-brand-gradient')}
            style={{ width: `${spentShare * 100}%` }}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Flow icon={<ArrowDownLeft className="size-4" />} label="Income" value={totals.income} accent />
        <Flow icon={<ArrowUpRight className="size-4" />} label="Expenses" value={totals.expense} />
      </div>
    </Card>
  );
}

function Flow({ icon, label, value, accent = false }: { icon: React.ReactNode; label: string; value: number; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.05] p-3.5 sm:p-4">
      <p className="flex items-center gap-2 text-[12.5px] font-medium text-white/60">
        <span
          className={cn(
            'flex size-6 items-center justify-center rounded-lg',
            accent ? 'bg-brand-gradient text-white' : 'bg-white/10 text-white/80',
          )}
          aria-hidden
        >
          {icon}
        </span>
        {label}
      </p>
      <p className={cn('mt-2 text-lg font-semibold tracking-[-0.02em] tabular sm:text-xl', accent ? 'text-brand-300' : 'text-white')}>
        {formatMoney(value)}
      </p>
    </div>
  );
}
