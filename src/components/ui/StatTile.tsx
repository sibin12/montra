import type { ReactNode } from 'react';
import type { BudgetLevel } from '@/services/calculations';
import { Card } from './Card';
import { cn } from './cn';

const TONES: Record<BudgetLevel, string> = {
  ok: '',
  warning: 'text-amber-600 dark:text-amber-400',
  over: 'text-rose-600 dark:text-rose-400',
};

/** Compact metric: label, value and an optional hint, with an optional leading icon. */
export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = 'ok',
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: BudgetLevel;
  className?: string;
}) {
  return (
    <Card className={cn('flex flex-col p-4 sm:p-5', className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="pt-1 text-[12.5px] leading-tight font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
        {icon && (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-zinc-950/[0.04] text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400">
            {icon}
          </span>
        )}
      </div>
      <p className={cn('mt-2 text-xl font-semibold tracking-[-0.02em] tabular sm:text-[22px]', TONES[tone])}>{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-zinc-400 dark:text-zinc-500">{hint}</p>}
    </Card>
  );
}
