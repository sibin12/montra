import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

type Variant = 'primary' | 'brand' | 'secondary' | 'ghost' | 'on-ink' | 'danger' | 'danger-ghost';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  /** Ink button: the default call to action. */
  primary:
    'bg-zinc-900 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_6px_16px_-8px_rgb(9_9_11/0.6)] hover:bg-zinc-800 active:bg-zinc-950 dark:bg-white dark:text-zinc-900 dark:shadow-[0_6px_16px_-8px_rgb(0_0_0/0.8)] dark:hover:bg-zinc-100',
  /** Gradient button: reserved for the single most important action on screen. */
  brand: 'bg-brand-gradient text-white shadow-glow hover:brightness-[1.06] active:brightness-95',
  secondary:
    'border border-zinc-950/[0.08] bg-white/80 text-zinc-800 shadow-soft hover:bg-white active:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-100 dark:shadow-none dark:hover:bg-white/10',
  ghost: 'text-zinc-600 hover:bg-zinc-950/[0.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100',
  /** Secondary action placed on an `ink` card. */
  'on-ink': 'border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]',
  danger: 'bg-rose-600 text-white shadow-[0_6px_16px_-8px_rgb(225_29_72/0.7)] hover:bg-rose-700 active:bg-rose-800',
  'danger-ghost': 'text-rose-600 hover:bg-rose-500/10 dark:text-rose-400',
};

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-[10px]',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-5 text-[15px] gap-2 rounded-2xl',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  block?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  block = false,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex shrink-0 items-center justify-center font-semibold tracking-[-0.005em] whitespace-nowrap transition-all duration-150 select-none active:scale-[0.985] disabled:opacity-50 disabled:active:scale-100',
        VARIANTS[variant],
        SIZES[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
  size?: 'sm' | 'md';
}

/** Square icon-only button. `label` becomes the accessible name and tooltip. */
export function IconButton({ label, children, size = 'md', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-zinc-950/[0.05] hover:text-zinc-900 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-zinc-100',
        size === 'sm' ? 'size-8' : 'size-10',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
