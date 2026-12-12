import { FlaskConical, Monitor, Moon, ShieldCheck, Sun } from 'lucide-react';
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
          <div className="divide-y divide-stone-100 px-5 pb-2 dark:divide-stone-800">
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
                          ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
                          : 'border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800',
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

        <CategoryManager />

        <DataManagement />

        <Card>
          <CardHeader title="Demo mode" />
          <div className="flex flex-col gap-3 px-5 pt-3 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-sm text-stone-500 dark:text-stone-400">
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
          className="flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-white p-5 text-sm transition-colors hover:border-stone-300 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
        >
          <ShieldCheck className="size-5 text-brand-600 dark:text-brand-400" aria-hidden />
          <span className="flex-1">
            <span className="block font-semibold">Privacy & data storage</span>
            <span className="text-stone-500 dark:text-stone-400">What is stored, where, and what the limits are</span>
          </span>
          <span className="text-stone-400" aria-hidden>
            →
          </span>
        </a>

        <p className="pb-4 text-center text-xs text-stone-400">Montra {__APP_VERSION__} · Your money. Your space. Data stored on this device only.</p>
      </div>
    </>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-stone-500 dark:text-stone-400">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
