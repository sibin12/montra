import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Category, TransactionType } from '@/types';
import { addCategory, updateCategory } from '@/db/repository';
import { CATEGORY_NAME_MAX, ValidationError } from '@/services/validation';
import { PALETTE } from '@/utils/palette';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { CATEGORY_ICONS, CategoryIcon } from '@/components/ui/CategoryIcon';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/components/ui/cn';

interface CategoryEditorProps {
  open: boolean;
  onClose: () => void;
  /** Category to edit; omit to create a new one. */
  category?: Category | null;
  /** Lock the type (e.g. when creating from the expense form). */
  fixedType?: TransactionType;
  onSaved?: (c: Category) => void;
}

export function CategoryEditor({ open, onClose, category, fixedType, onSaved }: CategoryEditorProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [icon, setIcon] = useState('circle-dot');
  const [color, setColor] = useState('teal');
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    setName(category?.name ?? '');
    setType(category?.type ?? fixedType ?? 'expense');
    setIcon(category?.icon ?? 'circle-dot');
    setColor(category?.color ?? 'teal');
    setError(undefined);
  }, [open, category, fixedType]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    setSaving(true);
    try {
      if (category) {
        await updateCategory(category.id, { name, icon, color });
        onSaved?.({ ...category, name: name.trim(), icon, color });
        toast({ message: 'Category updated' });
      } else {
        const created = await addCategory({ name, type, icon, color });
        onSaved?.(created);
        toast({ message: `Added “${created.name}”` });
      }
      onClose();
    } catch (err) {
      setError(err instanceof ValidationError ? (err.fields.name ?? err.message) : 'Could not save the category.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={category ? 'Edit category' : 'New category'}
      initialFocusRef={nameRef}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="flex items-center gap-3 rounded-2xl bg-stone-50 p-3 dark:bg-stone-950">
          <CategoryIcon category={{ icon, color }} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-medium">{name.trim() || 'Category name'}</p>
            <p className="text-sm text-stone-500 capitalize">{type}</p>
          </div>
        </div>

        {!category && !fixedType && (
          <Segmented
            label="Category type"
            value={type}
            onChange={setType}
            options={[
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
            ]}
            className="flex w-full"
          />
        )}

        <Field label="Name" error={error}>
          {(p) => (
            <TextInput
              {...p}
              ref={nameRef}
              value={name}
              maxLength={CATEGORY_NAME_MAX}
              onChange={(e) => {
                setName(e.target.value);
                setError(undefined);
              }}
              placeholder="e.g. Pets"
              invalid={Boolean(error)}
            />
          )}
        </Field>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-stone-700 dark:text-stone-300">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((p) => (
              <button
                key={p.key}
                type="button"
                aria-label={p.label}
                aria-pressed={color === p.key}
                onClick={() => setColor(p.key)}
                className={cn(
                  'size-8 rounded-full ring-offset-2 transition-shadow ring-offset-white dark:ring-offset-stone-900',
                  color === p.key ? 'ring-2 ring-stone-900 dark:ring-stone-100' : '',
                )}
                style={{ backgroundColor: p.hex }}
              />
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-stone-700 dark:text-stone-300">Icon</legend>
          <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-9">
            {Object.entries(CATEGORY_ICONS).map(([key, Icon]) => (
              <button
                key={key}
                type="button"
                aria-label={key.replace(/-/g, ' ')}
                aria-pressed={icon === key}
                onClick={() => setIcon(key)}
                className={cn(
                  'flex aspect-square items-center justify-center rounded-xl transition-colors',
                  icon === key
                    ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                    : 'text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800',
                )}
              >
                <Icon className="size-[18px]" />
              </button>
            ))}
          </div>
        </fieldset>

        <Button type="submit" variant="primary" size="lg" block loading={saving}>
          {category ? 'Save category' : 'Create category'}
        </Button>
      </form>
    </Sheet>
  );
}
