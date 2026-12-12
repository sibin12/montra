import { useId } from 'react';
import { cn } from '@/components/ui/cn';

/** The Montra monogram: a single stroked M with the brand gradient on an ink tile (same geometry as the app icon). */
export function MontraMark({ className, title }: { className?: string; title?: string }) {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bg = `mm-bg-${raw}`;
  const m = `mm-m-${raw}`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#27272a" />
          <stop offset="1" stopColor="#09090b" />
        </linearGradient>
        <linearGradient id={m} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#10b981" />
          <stop offset="1" stopColor="#67e8f9" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${bg})`} />
      <path
        d="M18 44V21l14 14 14-14v23"
        fill="none"
        stroke={`url(#${m})`}
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Mark + wordmark, optionally with the tagline. */
export function MontraLogo({ tagline = false }: { tagline?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <MontraMark className="size-9 rounded-[11px] shadow-[0_6px_16px_-6px_rgb(9_9_11/0.45)]" />
      <span className="leading-none">
        <span className="block text-[17px] font-semibold tracking-[-0.02em]">Montra</span>
        {tagline && <span className="mt-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Your money. Your space.</span>}
      </span>
    </span>
  );
}
