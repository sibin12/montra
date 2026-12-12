import { useState } from 'react';
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Category, TransactionType } from '@/types';
import { useCategories } from '@/hooks/useData';
import { countTransactionsInCategory, deleteCategory, setCategoryArchived } from '@/db/repository';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button, IconButton } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { Skeleton } from '@/components/ui/EmptyState';
import { useConfirm } from '@/components/ui/Confirm';
import { useToast } from '@/components/ui/Toast';
import { CategoryEditor } from './CategoryEditor';

export function CategoryManager() {
  const categories = useCategories();
  const [type, setType] = useState<TransactionType>('expense');
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);
  const confirm = useConfirm();
  const toast = useToast();

  const list = (categories ?? [])
    .filter((c) => c.type === type)
    .sort((a, b) => Number(a.archived) - Number(b.archived) || a.createdAt - b.createdAt);

  async function remove(c: Category) {
    const used = await countTransactionsInCategory(c.id);
    if (used > 0) {
      const ok = await confirm({
        title: `Archive “${c.name}”?`,
        message: `${used} transaction${used === 1 ? ' uses' : 's use'} this category, so it can’t be deleted without changing your history. Archiving hides it from new entries but keeps past records labelled.`,
        confirmLabel: 'Archive',
      });
      if (ok) {
        await setCategoryArchived(c.id, true);
        toast({ message: `“${c.name}” archived` });
      }
      return;
    }
    const ok = await confirm({
      title: `Delete “${c.name}”?`,
      message: 'No transactions use this category. Any budget set for it will be removed too.',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteCategory(c.id);
      toast({ message: `“${c.name}” deleted` });
    } catch (err) {
      toast({ message: err instanceof Error ? err.message : 'Could not delete the category', tone: 'error' });
    }
  }

  async function toggleArchive(c: Category) {
    await setCategoryArchived(c.id, !c.archived);
    toast({ message: c.archived ? `“${c.name}” restored` : `“${c.name}” archived` });
  }

  return (
    <Card>
      <CardHeader
        title="Categories"
        subtitle="Archived categories are hidden from new entries but keep old records labelled."
        action={
          <Button size="sm" icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
            New
          </Button>
        }
      />
      <div className="px-5 pt-4">
        <Segmented
          label="Category type"
          value={type}
          onChange={setType}
          options={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
        />
      </div>
      {!categories ? (
        <div className="space-y-2 p-5">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : (
        <ul className="px-3 pt-2 pb-3">
          {list.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-zinc-950/[0.03] dark:hover:bg-white/[0.05]">
              <CategoryIcon category={c} size="sm" className={c.archived ? 'opacity-50' : undefined} />
              <span className={`min-w-0 flex-1 truncate text-sm font-medium ${c.archived ? 'text-zinc-400' : ''}`}>
                {c.name}
                {c.archived && <span className="ml-2 text-xs font-normal">Archived</span>}
              </span>
              <IconButton size="sm" label={`Edit ${c.name}`} onClick={() => setEditing(c)}>
                <Pencil className="size-4" />
              </IconButton>
              <IconButton size="sm" label={c.archived ? `Restore ${c.name}` : `Archive ${c.name}`} onClick={() => void toggleArchive(c)}>
                {c.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
              </IconButton>
              <IconButton size="sm" label={`Delete ${c.name}`} onClick={() => void remove(c)} className="hover:text-rose-600">
                <Trash2 className="size-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <CategoryEditor open={creating} onClose={() => setCreating(false)} fixedType={type} />
      <CategoryEditor open={editing !== null} category={editing} onClose={() => setEditing(null)} />
    </Card>
  );
}
