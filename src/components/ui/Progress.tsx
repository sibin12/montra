import type { BudgetLevel } from '@/services/calculations';
import { cn } from './cn';

const COLORS: Record<BudgetLevel, string> = {
  ok: 'bg-brand-gradient',
  warning: 'bg-gradient-to-r from-amber-400 to-orange-500',
  over: 'bg-gradient-to-r from-rose-500 to-pink-500',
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
      className={cn('h-2 overflow-hidden rounded-full bg-zinc-950/[0.06] dark:bg-white/[0.08]', className)}
    >
      <div className={cn('h-full rounded-full transition-[width] duration-700 ease-out', COLORS[level])} style={{ width: `${pct}%` }} />
    </div>
  );
}
