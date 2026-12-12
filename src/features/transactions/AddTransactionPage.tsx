import { useState } from 'react';
import { useCategories, useSettings } from '@/hooks/useData';
import { navigate, useRoute } from '@/hooks/useRoute';
import { deleteTransaction } from '@/db/repository';
import { formatMoney } from '@/utils/money';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { PageHeader } from '@/components/layout/PageHeader';
import { TransactionForm } from './TransactionForm';

/** Full-page add screen (also the target of the home-screen "Add expense" shortcut). */
export function AddTransactionPage() {
  const categories = useCategories();
  const settings = useSettings();
  const toast = useToast();
  const { params } = useRoute();
  const [formKey, setFormKey] = useState(0);
  const initialType = params.get('type') === 'income' ? 'income' : 'expense';

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Add transaction" description="Amount, category, done. Everything else is optional." />
      <Card className="p-5 sm:p-6">
        {categories && settings ? (
          <TransactionForm
            key={formKey}
            categories={categories}
            settings={settings}
            initialType={initialType}
            onSaved={(tx) => {
              toast({
                message: `${tx.type === 'income' ? 'Income' : 'Expense'} of ${formatMoney(tx.amount)} added`,
                action: { label: 'Undo', onClick: () => void deleteTransaction(tx.id) },
              });
              setFormKey((k) => k + 1);
              navigate('/');
            }}
          />
        ) : (
          <div className="space-y-4">
            <Skeleton className="h-10" />
            <Skeleton className="h-20" />
            <Skeleton className="h-48" />
          </div>
        )}
      </Card>
    </div>
  );
}
