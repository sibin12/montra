import { useEffect, useState } from 'react';
import { useRoute } from '@/hooks/useRoute';
import { useSettings } from '@/hooks/useData';
import { useApplyTheme } from '@/hooks/useTheme';
import { MonthProvider } from '@/hooks/useMonth';
import { InstallProvider } from '@/hooks/useInstall';
import { ensureDefaults } from '@/db/repository';
import { seedDemoIfNeeded } from '@/services/demoData';
import { ToastProvider } from '@/components/ui/Toast';
import { ConfirmProvider } from '@/components/ui/Confirm';
import { AppShell } from '@/components/layout/AppShell';
import { TransactionEditorProvider } from '@/features/transactions/TransactionEditor';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { HistoryPage } from '@/features/transactions/HistoryPage';
import { AddTransactionPage } from '@/features/transactions/AddTransactionPage';
import { BudgetsPage } from '@/features/budgets/BudgetsPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { PrivacyPage } from '@/features/privacy/PrivacyPage';
import { StorageError } from './StorageError';
import { UpdatePrompt } from './UpdatePrompt';

function Page() {
  const { path } = useRoute();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [path]);
  switch (path) {
    case '/':
      return <DashboardPage />;
    case '/add':
      return <AddTransactionPage />;
    case '/transactions':
      return <HistoryPage />;
    case '/budgets':
      return <BudgetsPage />;
    case '/reports':
      return <ReportsPage />;
    case '/settings':
      return <SettingsPage />;
    case '/privacy':
      return <PrivacyPage />;
  }
}

function ThemeSync() {
  const settings = useSettings();
  useApplyTheme(settings?.theme);
  return null;
}

export function App() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    ensureDefaults()
      .then(seedDemoIfNeeded)
      .then(() => setStatus('ready'))
      .catch((e: unknown) => {
        setError(e instanceof Error ? `${e.name}: ${e.message}` : String(e));
        setStatus('error');
      });
  }, []);

  if (status === 'error') return <StorageError detail={error} />;

  return (
    <ToastProvider>
      <ConfirmProvider>
        <InstallProvider>
        <MonthProvider>
          <TransactionEditorProvider>
            {status === 'ready' && <ThemeSync />}
            <UpdatePrompt />
            <AppShell>{status === 'ready' ? <Page /> : null}</AppShell>
          </TransactionEditorProvider>
        </MonthProvider>
        </InstallProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}
