import { useEffect, useRef, useState } from 'react';
import { Download, FileJson, FileSpreadsheet, HardDrive, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useSettings, useTransactionCount } from '@/hooks/useData';
import { clearAllData, getAllTransactions, updateSettings } from '@/db/repository';
import { getDb, isDemoMode } from '@/db/database';
import {
  backupFileName,
  createBackup,
  csvFileName,
  describeSummary,
  parseBackup,
  restoreBackup,
  transactionsToCsv,
} from '@/services/backup';
import { downloadText } from '@/utils/download';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/Confirm';
import { useToast } from '@/components/ui/Toast';

const MAX_BACKUP_BYTES = 50 * 1024 * 1024;

export function DataManagement() {
  const settings = useSettings();
  const count = useTransactionCount();
  const confirm = useConfirm();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<null | 'export' | 'restore' | 'csv' | 'clear'>(null);

  async function exportJson() {
    setBusy('export');
    try {
      const backup = await createBackup();
      downloadText(JSON.stringify(backup, null, 2), backupFileName(), 'application/json');
      await updateSettings({ lastBackupAt: Date.now() });
      toast({ message: 'Backup saved to your downloads' });
    } catch {
      toast({ message: 'Could not create the backup', tone: 'error' });
    } finally {
      setBusy(null);
    }
  }

  async function exportCsv() {
    setBusy('csv');
    try {
      const [transactions, categories] = await Promise.all([getAllTransactions(), getDb().categories.toArray()]);
      downloadText(transactionsToCsv(transactions, categories), csvFileName(), 'text/csv;charset=utf-8');
      toast({ message: `Exported ${transactions.length} transactions as CSV` });
    } catch {
      toast({ message: 'Could not export CSV', tone: 'error' });
    } finally {
      setBusy(null);
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      toast({ message: 'That file is too large to be a Montra backup', tone: 'error' });
      return;
    }
    setBusy('restore');
    try {
      const parsed = parseBackup(await file.text());
      if (!parsed.ok) {
        toast({ message: parsed.error, tone: 'error', duration: 7000 });
        return;
      }
      const when = parsed.summary.exportedAt ? new Date(parsed.summary.exportedAt) : null;
      const ok = await confirm({
        title: 'Restore this backup?',
        message: (
          <>
            <p>
              The backup{when && !Number.isNaN(when.getTime()) ? ` from ${when.toLocaleString('en-IN')}` : ''} contains{' '}
              <strong className="font-semibold text-stone-900 dark:text-stone-100">{describeSummary(parsed.summary)}</strong>.
            </p>
            <p className="mt-2">
              It will <strong className="font-semibold text-stone-900 dark:text-stone-100">replace everything</strong> currently in the app
              {count ? ` (${count} transactions)` : ''}. Export a backup of the current data first if you might need it.
            </p>
          </>
        ),
        confirmLabel: 'Replace and restore',
        tone: 'danger',
      });
      if (!ok) return;
      await restoreBackup(parsed.backup);
      toast({ message: `Restored ${parsed.summary.transactions} transactions` });
    } catch {
      toast({ message: 'Restore failed. Your existing data was not changed.', tone: 'error', duration: 7000 });
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function clearEverything() {
    const ok = await confirm({
      title: 'Delete all data?',
      message: (
        <>
          <p>
            This permanently deletes every transaction, budget, custom category and setting stored in this browser. It cannot be
            undone.
          </p>
          <p className="mt-2">If you might need your records later, export a backup first.</p>
        </>
      ),
      confirmLabel: 'Delete everything',
      tone: 'danger',
      typeToConfirm: 'DELETE',
    });
    if (!ok) return;
    setBusy('clear');
    try {
      await clearAllData();
      toast({ message: 'All data deleted' });
    } catch {
      toast({ message: 'Could not delete the data', tone: 'error' });
    } finally {
      setBusy(null);
    }
  }

  const last = settings?.lastBackupAt ?? null;

  return (
    <>
      <Card>
        <CardHeader title="Backup & restore" subtitle={isDemoMode() ? 'You are in demo mode: these actions use the demo data only.' : undefined} />
        <div className="space-y-5 px-5 pt-4 pb-5">
          <div className="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">Back up regularly</p>
              <p className="mt-1">
                Your records exist only in this browser on this device. They are lost if you clear site data, uninstall the browser,
                use private browsing, or lose the device. A backup file is the only way to get them back or move them to another device.
              </p>
            </div>
          </div>

          <p className="text-sm text-stone-500 dark:text-stone-400">
            {last ? (
              <>
                Last backup <strong className="font-medium text-stone-800 dark:text-stone-200">{formatDistanceToNow(last, { addSuffix: true })}</strong>.
              </>
            ) : (
              'You have not exported a backup yet.'
            )}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <ActionTile
              icon={<FileJson className="size-5" />}
              title="Export backup"
              text="Everything, as a JSON file you can restore later."
              button={
                <Button variant="primary" icon={<Download className="size-4" />} loading={busy === 'export'} onClick={() => void exportJson()}>
                  Download backup
                </Button>
              }
            />
            <ActionTile
              icon={<Upload className="size-5" />}
              title="Restore backup"
              text="Replace current data with a Montra backup file."
              button={
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden
                    onChange={(e) => void onFile(e.target.files?.[0])}
                  />
                  <Button icon={<Upload className="size-4" />} loading={busy === 'restore'} onClick={() => fileRef.current?.click()}>
                    Choose file…
                  </Button>
                </>
              }
            />
            <ActionTile
              icon={<FileSpreadsheet className="size-5" />}
              title="Export to spreadsheet"
              text="All transactions as CSV for Excel or Google Sheets. Not restorable."
              button={
                <Button icon={<Download className="size-4" />} loading={busy === 'csv'} disabled={!count} onClick={() => void exportCsv()}>
                  Download CSV
                </Button>
              }
            />
            <StorageTile />
          </div>
        </div>
      </Card>

      <Card className="border-rose-200 dark:border-rose-500/20">
        <CardHeader title="Danger zone" />
        <div className="flex flex-col gap-3 px-5 pt-3 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Delete every record stored by Montra in this browser and start fresh.
          </p>
          <Button variant="danger" icon={<Trash2 className="size-4" />} loading={busy === 'clear'} onClick={() => void clearEverything()}>
            Clear all data
          </Button>
        </div>
      </Card>
    </>
  );
}

function ActionTile({ icon, title, text, button }: { icon: React.ReactNode; title: string; text: string; button: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-xl border border-stone-200 p-4 dark:border-stone-800">
      <div className="flex items-center gap-2 text-stone-700 dark:text-stone-300">
        {icon}
        <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">{title}</p>
      </div>
      <p className="mt-1.5 mb-4 flex-1 text-sm text-stone-500 dark:text-stone-400">{text}</p>
      <div>{button}</div>
    </div>
  );
}

/** Shows whether the browser has promised not to evict our storage, and lets the user ask for it. */
function StorageTile() {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState<string | null>(null);
  const supported = typeof navigator !== 'undefined' && Boolean(navigator.storage?.persist);
  const toast = useToast();

  useEffect(() => {
    if (!supported) return;
    void navigator.storage.persisted().then(setPersisted);
    void navigator.storage.estimate?.().then((e) => {
      if (e.usage !== undefined) setUsage(`${(e.usage / 1024 / 1024).toFixed(1)} MB used`);
    });
  }, [supported]);

  async function request() {
    const granted = await navigator.storage.persist();
    setPersisted(granted);
    toast(
      granted
        ? { message: 'The browser will keep your data unless you clear it yourself' }
        : { message: 'The browser declined for now. Installing the app or using it often usually helps.', tone: 'info', duration: 6000 },
    );
  }

  return (
    <div className="flex flex-col rounded-xl border border-stone-200 p-4 dark:border-stone-800">
      <div className="flex items-center gap-2 text-stone-700 dark:text-stone-300">
        <HardDrive className="size-5" />
        <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">Storage</p>
      </div>
      <p className="mt-1.5 mb-4 flex-1 text-sm text-stone-500 dark:text-stone-400">
        {!supported
          ? 'This browser does not report storage status.'
          : persisted
            ? 'Protected: the browser will not clear it automatically when space runs low.'
            : 'Not protected: the browser may clear it when the device runs low on space.'}
        {usage && <span className="mt-1 block text-xs">{usage}</span>}
      </p>
      {supported && !persisted && (
        <div>
          <Button onClick={() => void request()}>Ask browser to keep data</Button>
        </div>
      )}
    </div>
  );
}
