import { CircleCheck, Download, FlaskConical, Monitor, Moon, ShieldCheck, Sun } from 'lucide-react';
import type { ThemePreference } from '@/types';
import { useSettings } from '@/hooks/useData';
import { href } from '@/hooks/useRoute';
import { updateSettings } from '@/db/repository';
import { enterDemo, exitDemo, isDemoMode } from '@/db/database';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { PageHeader } from '@/components/layout/PageHeader';
import { cn } from '@/components/ui/cn';
import { CategoryManager } from './CategoryManager';
import { useInstall } from '@/hooks/useInstall';
import { MontraMark } from '@/components/brand/MontraMark';
import { DataManagement } from './DataManagement';

const THEMES: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export function SettingsPage() {
  const settings = useSettings();
  const demo = isDemoMode();

  return (
    <>
      <PageHeader title="Settings" />
      <div className="space-y-5">
        <Card>
          <CardHeader title="Preferences" />
          <div className="divide-y divide-zinc-950/[0.05] px-5 pb-2 dark:divide-white/[0.06]">
            <Row label="Theme">
              <div className="flex gap-1.5" role="radiogroup" aria-label="Theme">
                {THEMES.map((t) => {
                  const active = settings?.theme === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => void updateSettings({ theme: t.value })}
                      className={cn(
                        'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors',
                        active
                          ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                          : 'border-zinc-950/[0.08] text-zinc-600 hover:bg-zinc-950/[0.03] dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.05]',
                      )}
                    >
                      <t.icon className="size-4" aria-hidden />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </Row>
            <Row label="Week starts on" hint="Used by weekly reports">
              <Segmented
                label="Week starts on"
                size="sm"
                value={String(settings?.weekStartsOn ?? 1) as '0' | '1'}
                onChange={(v) => void updateSettings({ weekStartsOn: v === '0' ? 0 : 1 })}
                options={[
                  { value: '1', label: 'Monday' },
                  { value: '0', label: 'Sunday' },
                ]}
              />
            </Row>
            <Row label="Budget warning" hint="Warn when a budget reaches this share">
              <Segmented
                label="Budget warning threshold"
                size="sm"
                value={String(Math.round((settings?.budgetWarningThreshold ?? 0.8) * 100)) as '70' | '80' | '90'}
                onChange={(v) => void updateSettings({ budgetWarningThreshold: Number(v) / 100 })}
                options={[
                  { value: '70', label: '70%' },
                  { value: '80', label: '80%' },
                  { value: '90', label: '90%' },
                ]}
              />
            </Row>
          </div>
        </Card>

        <InstallCard />

        <CategoryManager />

        <DataManagement />

        <Card>
          <CardHeader title="Demo mode" />
          <div className="flex flex-col gap-3 px-5 pt-3 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-sm text-zinc-500 dark:text-zinc-400">
              <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
              {demo
                ? 'You are exploring sample data in a separate store. Exiting deletes the sample data.'
                : 'Explore the app with six months of sample data, kept in a separate store from your real records.'}
            </p>
            <Button onClick={() => (demo ? void exitDemo() : enterDemo())}>
              {demo ? 'Exit demo' : 'Open demo'}
            </Button>
          </div>
        </Card>

        <a
          href={href('/privacy')}
          className="flex items-center gap-3 rounded-card border border-zinc-950/[0.05] bg-white/80 p-5 text-sm shadow-soft transition-colors hover:bg-white dark:border-white/[0.06] dark:bg-zinc-900/60 dark:shadow-none dark:hover:bg-zinc-900/80"
        >
          <ShieldCheck className="size-5 text-brand-600 dark:text-brand-400" aria-hidden />
          <span className="flex-1">
            <span className="block font-semibold">Privacy & data storage</span>
            <span className="text-zinc-500 dark:text-zinc-400">What is stored, where, and what the limits are</span>
          </span>
          <span className="text-zinc-400" aria-hidden>
            →
          </span>
        </a>

        <p className="pb-4 text-center text-xs text-zinc-400">Montra {__APP_VERSION__} · Your money. Your space. Data stored on this device only.</p>
      </div>
    </>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function InstallCard() {
  const install = useInstall();
  const installed = install.status === 'installed';
  return (
    <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
      <MontraMark className="size-12 rounded-[14px] shadow-soft" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{installed ? 'Montra is installed' : 'Install Montra on this device'}</p>
        <p className="mt-0.5 text-[13px] text-zinc-500 dark:text-zinc-400">
          {installed
            ? 'You’re using the installed app. It works offline and opens from your home screen.'
            : 'Add it to your home screen: full-screen, offline, and safer from browser data clean-ups.'}
        </p>
      </div>
      {installed ? (
        <span className="flex items-center gap-1.5 text-sm font-medium text-brand-700 dark:text-brand-400">
          <CircleCheck className="size-4" aria-hidden /> Installed
        </span>
      ) : (
        <Button variant="brand" icon={<Download className="size-4" />} onClick={install.open}>
          {install.status === 'prompt' ? 'Install app' : 'How to install'}
        </Button>
      )}
    </Card>
  );
}
