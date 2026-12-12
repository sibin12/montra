import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type Ref } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn';

const CONTROL =
  'block w-full rounded-xl border border-zinc-950/[0.08] bg-white/75 px-3.5 text-[15px] text-zinc-900 shadow-[inset_0_1px_2px_rgb(9_9_11/0.03)] placeholder:text-zinc-400 transition-[border-color,box-shadow,background-color] focus:border-brand-500/70 focus:bg-white focus:ring-4 focus:ring-brand-500/12 focus:outline-none disabled:opacity-60 dark:border-white/10 dark:bg-zinc-950/40 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:bg-zinc-950/60';

const INVALID = 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15 dark:border-rose-500/70';

interface FieldProps {
  label: ReactNode;
  error?: string | undefined;
  hint?: ReactNode;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode;
  className?: string;
  optional?: boolean;
}

/** Label + control + hint/error wiring with correct ids for screen readers. */
export function Field({ label, error, hint, children, className, optional }: FieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-zinc-600 dark:text-zinc-300">
        {label}
        {optional && <span className="ml-1 font-normal text-zinc-400">(optional)</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-rose-600 dark:text-rose-400" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({
  className,
  invalid,
  ref,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; ref?: Ref<HTMLInputElement> }) {
  return <input ref={ref} className={cn(CONTROL, 'h-11', invalid && INVALID, className)} {...rest} />;
}

export function Select({
  className,
  invalid,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <select className={cn(CONTROL, 'h-11 appearance-none pr-9', invalid && INVALID, className)} {...rest}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-zinc-400" aria-hidden />
    </div>
  );
}
