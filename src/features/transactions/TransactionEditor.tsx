import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import type { Transaction, TransactionType } from '@/types';
import { deleteTransaction, restoreTransaction } from '@/db/repository';
import { useCategories, useSettings } from '@/hooks/useData';
import { formatMoney } from '@/utils/money';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useConfirm } from '@/components/ui/Confirm';
import { TransactionForm } from './TransactionForm';

interface EditorApi {
  openNew: (type?: TransactionType) => void;
  openEdit: (tx: Transaction) => void;
}

const EditorContext = createContext<EditorApi | null>(null);

type EditorState = { mode: 'closed' } | { mode: 'new'; type: TransactionType; key: number } | { mode: 'edit'; tx: Transaction };

/** Hosts the add/edit sheet so any screen can open it. */
export function TransactionEditorProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<EditorState>({ mode: 'closed' });
  const categories = useCategories();
  const settings = useSettings();
  const toast = useToast();

  const api = useMemo<EditorApi>(
    () => ({
      openNew: (type = 'expense') => setState({ mode: 'new', type, key: Date.now() }),
      openEdit: (tx) => setState({ mode: 'edit', tx }),
    }),
    [],
  );

  const close = useCallback(() => setState({ mode: 'closed' }), []);
  const remove = useDeleteTransaction(close);

  const open = state.mode !== 'closed';
  const ready = categories && settings;

  return (
    <EditorContext.Provider value={api}>
      {children}
      <Sheet
        open={open}
        onClose={close}
        title={state.mode === 'edit' ? 'Edit transaction' : 'Add transaction'}
        size="lg"
      >
        {open && ready && (
          <TransactionForm
            key={state.mode === 'edit' ? state.tx.id : state.key}
            categories={categories}
            settings={settings}
            existing={state.mode === 'edit' ? state.tx : undefined}
            initialType={state.mode === 'new' ? state.type : state.tx.type}
            stickyActions
            onSaved={(tx, mode) => {
              close();
              if (mode === 'created') {
                toast({
                  message: `${tx.type === 'income' ? 'Income' : 'Expense'} of ${formatMoney(tx.amount)} added`,
                  action: {
                    label: 'Undo',
                    onClick: () => {
                      void deleteTransaction(tx.id);
                    },
                  },
                });
              } else {
                toast({ message: 'Transaction updated' });
              }
            }}
            secondaryAction={
              state.mode === 'edit' ? (
                <Button
                  size="lg"
                  variant="danger-ghost"
                  icon={<Trash2 className="size-4" />}
                  onClick={() => void remove(state.tx)}
                  aria-label="Delete transaction"
                >
                  <span className="hidden sm:inline">Delete</span>
                </Button>
              ) : undefined
            }
          />
        )}
      </Sheet>
    </EditorContext.Provider>
  );
}

export function useTransactionEditor(): EditorApi {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error('useTransactionEditor must be used inside TransactionEditorProvider');
  return ctx;
}

/** Confirm → delete → "Undo" toast that restores the exact record. */
export function useDeleteTransaction(after?: () => void): (tx: Transaction) => Promise<void> {
  const confirm = useConfirm();
  const toast = useToast();
  return useCallback(
    async (tx: Transaction) => {
      const ok = await confirm({
        title: 'Delete this transaction?',
        message: `${tx.type === 'income' ? 'Income' : 'Expense'} of ${formatMoney(tx.amount)}${tx.description ? ` — “${tx.description}”` : ''} will be removed.`,
        confirmLabel: 'Delete',
        tone: 'danger',
      });
      if (!ok) return;
      try {
        const removed = await deleteTransaction(tx.id);
        after?.();
        toast({
          message: 'Transaction deleted',
          action: removed ? { label: 'Undo', onClick: () => void restoreTransaction(removed) } : undefined,
        });
      } catch {
        toast({ message: 'Could not delete the transaction', tone: 'error' });
      }
    },
    [confirm, toast, after],
  );
}
