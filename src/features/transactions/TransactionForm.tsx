import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { addDays } from 'date-fns';
import type { AppSettings, Category, PaymentMethod, Transaction, TransactionInput, TransactionType } from '@/types';
import { PAYMENT_METHODS } from '@/types';
import { addTransaction, updateTransaction } from '@/db/repository';
import { DESCRIPTION_MAX, ValidationError, type FieldErrors } from '@/services/validation';
import { paiseToInput, parseAmount } from '@/utils/money';
import { isValidISODate, todayISO, toISODate } from '@/utils/dates';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { cn } from '@/components/ui/cn';
import { CategoryEditor } from '@/features/settings/CategoryEditor';

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  upi: 'UPI',
  card: 'Card',
  bank: 'Bank',
  other: 'Other',
};

const TYPE_OPTIONS = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
] as const;

interface TransactionFormProps {
  categories: Category[];
  settings: AppSettings;
  /** Present when editing. */
  existing?: Transaction | undefined;
  initialType?: TransactionType;
  onSaved: (tx: Transaction, mode: 'created' | 'updated') => void;
  /** Extra buttons rendered next to Save (e.g. Delete when editing). */
  secondaryAction?: React.ReactNode;
  autoFocus?: boolean;
  /** Pin the save button to the bottom of a scrolling sheet. */
  stickyActions?: boolean;
}

type Errors = FieldErrors<keyof TransactionInput | 'form'>;

function defaultCategoryFor(type: TransactionType, settings: AppSettings, categories: Category[]): string {
  const remembered = type === 'expense' ? settings.lastExpenseCategoryId : settings.lastIncomeCategoryId;
  const usable = categories.filter((c) => c.type === type && !c.archived);
  if (remembered && usable.some((c) => c.id === remembered)) return remembered;
  return usable[0]?.id ?? '';
}

/**
 * Add/edit form, tuned for speed: the amount field is focused, the last-used
 * category and payment method are preselected and the date defaults to today,
 * so a typical expense is "type amount → Enter".
 */
export function TransactionForm({
  categories,
  settings,
  existing,
  initialType = 'expense',
  onSaved,
  secondaryAction,
  autoFocus = true,
  stickyActions = false,
}: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>(existing?.type ?? initialType);
  const [amountText, setAmountText] = useState(existing ? paiseToInput(existing.amount) : '');
  const [categoryId, setCategoryId] = useState(existing?.categoryId ?? defaultCategoryFor(initialType, settings, categories));
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(existing?.paymentMethod ?? settings.lastPaymentMethod);
  const [description, setDescription] = useState(existing?.description ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) {
      const id = requestAnimationFrame(() => amountRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
    return undefined;
  }, [autoFocus]);

  const visibleCategories = useMemo(
    () =>
      categories
        .filter((c) => c.type === type && (!c.archived || c.id === existing?.categoryId))
        .sort((a, b) => a.createdAt - b.createdAt),
    [categories, type, existing?.categoryId],
  );

  const today = todayISO();
  const yesterday = toISODate(addDays(new Date(), -1));

  function switchType(next: TransactionType) {
    if (next === type) return;
    setType(next);
    setCategoryId(defaultCategoryFor(next, settings, categories));
    setErrors((e) => ({ ...e, categoryId: undefined }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    const next: Errors = {};
    const parsed = parseAmount(amountText);
    if (!parsed.ok) next.amount = parsed.error;
    if (!categoryId) next.categoryId = 'Choose a category';
    if (!isValidISODate(date)) next.date = 'Choose a valid date';
    if (description.length > DESCRIPTION_MAX) next.description = `Keep it under ${DESCRIPTION_MAX} characters`;
    setErrors(next);
    if (Object.keys(next).length > 0 || !parsed.ok) {
      if (next.amount) amountRef.current?.focus();
      return;
    }
    const input: TransactionInput = { type, amount: parsed.paise, categoryId, date, paymentMethod, description };
    setSaving(true);
    try {
      const saved = existing ? await updateTransaction(existing.id, input) : await addTransaction(input);
      onSaved(saved, existing ? 'updated' : 'created');
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.fields as Errors);
      else setErrors({ form: err instanceof Error ? err.message : 'Could not save. Please try again.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
    <form onSubmit={submit} noValidate className="space-y-5">
      <Segmented label="Transaction type" value={type} onChange={switchType} options={TYPE_OPTIONS} className="flex w-full" />

      <div>
        <label htmlFor="amount" className="sr-only">
          Amount in rupees
        </label>
        <div
          className={cn(
            'flex items-baseline gap-1 rounded-2xl border bg-zinc-950/[0.03] px-4 py-3 transition-colors focus-within:border-brand-500 focus-within:ring-3 focus-within:ring-brand-500/15 dark:bg-black/20',
            errors.amount ? 'border-rose-400' : 'border-zinc-950/[0.08] dark:border-white/10',
          )}
        >
          <span className="text-2xl font-medium text-zinc-400">₹</span>
          <input
            ref={amountRef}
            id="amount"
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            placeholder="0"
            value={amountText}
            onChange={(e) => {
              setAmountText(e.target.value);
              if (errors.amount) setErrors((x) => ({ ...x, amount: undefined }));
            }}
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={errors.amount ? 'amount-error' : undefined}
            className="w-full min-w-0 bg-transparent text-4xl font-semibold tracking-tight tabular text-zinc-900 placeholder:text-zinc-300 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-600"
          />
        </div>
        {errors.amount && (
          <p id="amount-error" role="alert" className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">
            {errors.amount}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">Category</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {visibleCategories.map((c) => {
            const active = c.id === categoryId;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCategoryId(c.id);
                  setErrors((x) => ({ ...x, categoryId: undefined }));
                }}
                className={cn(
                  'flex min-h-[4.75rem] flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2 text-center text-xs leading-tight font-medium transition-all',
                  active
                    ? 'border-brand-500/50 bg-brand-500/[0.07] text-zinc-900 ring-1 ring-brand-500/40 dark:border-brand-400/40 dark:bg-brand-400/10 dark:text-white dark:ring-brand-400/30'
                    : 'border-zinc-950/[0.07] bg-white/50 text-zinc-600 hover:border-zinc-950/15 hover:bg-white dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-zinc-400 dark:hover:border-white/15 dark:hover:bg-white/[0.05]',
                )}
              >
                <CategoryIcon category={c} size="sm" />
                <span className="line-clamp-2">{c.name}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setCreatingCategory(true)}
            className="flex min-h-[4.5rem] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-300 px-1.5 py-2 text-xs font-medium text-zinc-500 hover:border-zinc-400 hover:text-zinc-800 dark:border-white/10 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            <Plus className="size-4" aria-hidden />
            New
          </button>
        </div>
        {errors.categoryId && (
          <p role="alert" className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">
            {errors.categoryId}
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">Date</legend>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: today, label: 'Today' },
            { value: yesterday, label: 'Yesterday' },
          ].map((d) => (
            <Chip key={d.label} active={date === d.value} onClick={() => setDate(d.value)}>
              {d.label}
            </Chip>
          ))}
          <input
            type="date"
            aria-label="Pick a date"
            value={date}
            max="2099-12-31"
            min="2000-01-01"
            onChange={(e) => setDate(e.target.value)}
            className={cn(
              'h-9 rounded-full border bg-white/70 px-3 text-sm text-zinc-700 focus:border-brand-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-200',
              date !== today && date !== yesterday
                ? 'border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100'
                : 'border-zinc-950/[0.08] dark:border-white/10',
            )}
          />
        </div>
        {errors.date && (
          <p role="alert" className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">
            {errors.date}
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">Paid with</legend>
        <div className="flex flex-wrap gap-2">
          {PAYMENT_METHODS.map((m) => (
            <Chip key={m} active={paymentMethod === m} onClick={() => setPaymentMethod(m)}>
              {PAYMENT_LABELS[m]}
            </Chip>
          ))}
        </div>
      </fieldset>

      <Field label="Note" optional error={errors.description}>
        {(p) => (
          <TextInput
            {...p}
            value={description}
            maxLength={DESCRIPTION_MAX}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={type === 'expense' ? 'e.g. Lunch at office' : 'e.g. December salary'}
            enterKeyHint="done"
          />
        )}
      </Field>

      {errors.form && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
          {errors.form}
        </p>
      )}

      <div
        className={cn(
          'flex gap-2 pt-1',
          stickyActions &&
            'sticky -bottom-5 -mx-5 -mb-5 border-t border-zinc-950/[0.06] bg-white/95 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:-mx-6 sm:px-6 dark:border-white/[0.07] dark:bg-zinc-900/95',
        )}
      >
        {secondaryAction}
        <Button type="submit" variant={existing ? 'primary' : 'brand'} size="lg" className="min-w-0 flex-1" loading={saving}>
          {existing ? 'Save changes' : `Add ${type}`}
        </Button>
      </div>
    </form>
    {/* Outside the <form>: forms must not nest. */}
    <CategoryEditor
      open={creatingCategory}
      onClose={() => setCreatingCategory(false)}
      fixedType={type}
      onSaved={(c) => {
        setCategoryId(c.id);
        setCreatingCategory(false);
      }}
    />
    </>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'h-9 rounded-full border px-3.5 text-sm font-medium transition-colors',
        active
          ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
          : 'border-zinc-950/[0.08] text-zinc-600 hover:bg-zinc-950/[0.03] dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.05]',
      )}
    >
      {children}
    </button>
  );
}
