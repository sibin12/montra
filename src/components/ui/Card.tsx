import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export type CardVariant = 'surface' | 'ink' | 'inset';

/**
 * Surfaces:
 * - `surface` (default): translucent, softly elevated panel.
 * - `ink`: dark lit hero panel with brand glow; use for the one key figure on a screen.
 * - `inset`: quiet recessed panel for grouped content inside other surfaces.
 */
export const CARD_VARIANTS: Record<CardVariant, string> = {
  surface:
    'rounded-card border border-zinc-950/[0.05] bg-white/80 shadow-soft dark:border-white/[0.06] dark:bg-zinc-900/60 dark:shadow-none',
  ink: 'surface-ink rounded-[1.625rem] border border-white/[0.06] shadow-elevated',
  inset: 'rounded-2xl bg-zinc-950/[0.025] dark:bg-white/[0.03]',
};

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

export function Card({ variant = 'surface', className, ...rest }: CardProps) {
  return <div className={cn(CARD_VARIANTS[variant], className)} {...rest} />;
}

export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-zinc-900 dark:text-zinc-50">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
