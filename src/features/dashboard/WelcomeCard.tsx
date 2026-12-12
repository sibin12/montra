import { FlaskConical, HardDrive, Lock, Plus, WifiOff, Zap } from 'lucide-react';
import { enterDemo } from '@/db/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { href } from '@/hooks/useRoute';

const POINTS = [
  { icon: Lock, title: 'Private by design', text: 'No account, no login, no cloud. Your records are stored only in this browser.' },
  { icon: Zap, title: 'Seconds to log', text: 'Tap +, type the amount, press Enter. Your last category is remembered.' },
  { icon: WifiOff, title: 'Works offline', text: 'Install it to your home screen and use it anywhere, even without internet.' },
];

/** First-run screen shown until the first transaction exists. */
export function WelcomeCard({ onAdd, onAddIncome }: { onAdd: () => void; onAddIncome: () => void }) {
  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <div className="p-6 sm:p-8">
          <p className="text-sm font-medium text-brand-700 dark:text-brand-400">Montra · Your money. Your space.</p>
          <h2 className="mt-2 max-w-lg text-2xl font-semibold tracking-tight sm:text-3xl">
            Know where your money goes — without handing it to anyone.
          </h2>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-stone-500 dark:text-stone-400">
            Add an expense or your income to get started. Budgets, charts and reports build themselves from what you record.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="primary" size="lg" icon={<Plus className="size-4" />} onClick={onAdd}>
              Add first expense
            </Button>
            <Button size="lg" onClick={onAddIncome}>
              Add income
            </Button>
          </div>
        </div>
        <div className="grid gap-px border-t border-stone-100 bg-stone-100 sm:grid-cols-3 dark:border-stone-800 dark:bg-stone-800">
          {POINTS.map((p) => (
            <div key={p.title} className="bg-white p-5 dark:bg-stone-900">
              <p.icon className="size-5 text-stone-700 dark:text-stone-300" aria-hidden />
              <p className="mt-3 text-sm font-semibold">{p.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-stone-500 dark:text-stone-400">{p.text}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="flex items-start gap-3 p-5">
          <HardDrive className="mt-0.5 size-5 shrink-0 text-stone-500" aria-hidden />
          <div className="text-sm">
            <p className="font-semibold">Remember to back up</p>
            <p className="mt-1 leading-relaxed text-stone-500 dark:text-stone-400">
              Data stays on this device only. Export a backup now and then from{' '}
              <a className="font-medium text-stone-800 underline underline-offset-2 dark:text-stone-200" href={href('/settings')}>
                Settings
              </a>
              .
            </p>
          </div>
        </Card>
        <Card className="flex items-start gap-3 p-5">
          <FlaskConical className="mt-0.5 size-5 shrink-0 text-stone-500" aria-hidden />
          <div className="text-sm">
            <p className="font-semibold">Just looking around?</p>
            <p className="mt-1 leading-relaxed text-stone-500 dark:text-stone-400">
              Open a demo with sample data. It uses a separate store, so nothing mixes with your real records.
            </p>
            <button
              type="button"
              className="mt-2 font-medium text-stone-800 underline underline-offset-2 dark:text-stone-200"
              onClick={enterDemo}
            >
              Try demo mode
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
