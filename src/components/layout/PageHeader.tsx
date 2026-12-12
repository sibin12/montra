import type { ReactNode } from 'react';

export function PageHeader({
  title,
  eyebrow,
  description,
  actions,
}: {
  title: string;
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-7 flex animate-rise flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-9">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1.5 text-[13px] font-medium text-zinc-500 dark:text-zinc-400">{eyebrow}</p>}
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.03em] text-zinc-950 sm:text-[32px] dark:text-white">{title}</h1>
        {description && <p className="mt-1.5 max-w-xl text-sm text-zinc-500 dark:text-zinc-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
