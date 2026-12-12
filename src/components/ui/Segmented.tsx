import { cn } from './cn';

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (v: T) => void;
  options: ReadonlyArray<{ value: T; label: string }>;
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}

/** Pill-style single choice (radio group semantics). */
export function Segmented<T extends string>({ value, onChange, options, label, size = 'md', className }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex rounded-xl bg-zinc-950/[0.05] p-1 dark:bg-white/[0.06]', className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex-1 rounded-lg font-medium whitespace-nowrap transition-all duration-150',
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-[13px]',
              active
                ? 'bg-white text-zinc-900 shadow-[0_1px_2px_rgb(9_9_11/0.06),0_2px_8px_-2px_rgb(9_9_11/0.1)] dark:bg-zinc-700/70 dark:text-white dark:shadow-none'
                : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
