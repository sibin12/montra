import type { ReactNode } from 'react';
import { cn } from './cn';

export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-zinc-950/[0.06] bg-gradient-to-b from-white to-zinc-100 text-zinc-500 shadow-soft dark:border-white/[0.08] dark:from-zinc-800 dark:to-zinc-900 dark:text-zinc-400">
        {icon}
      </div>
      <h3 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
      {children && <p className="mt-1 max-w-xs text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-zinc-950/[0.06] dark:bg-white/[0.06]', className)} aria-hidden />;
}
