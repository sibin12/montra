import type { BudgetLevel } from '@/services/calculations';
import { cn } from './cn';

const COLORS: Record<BudgetLevel, string> = {
  ok: 'bg-brand-500',
  warning: 'bg-amber-500',
  over: 'bg-rose-500',
};

export function ProgressBar({ ratio, level, label, className }: { ratio: number; level: BudgetLevel; label: string; className?: string }) {
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
      className={cn('h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800', className)}
    >
      <div className={cn('h-full rounded-full transition-[width] duration-500 ease-out', COLORS[level])} style={{ width: `${pct}%` }} />
    </div>
  );
}
