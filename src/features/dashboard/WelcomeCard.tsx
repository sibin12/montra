import { FlaskConical, HardDrive, Lock, Plus, WifiOff, Zap } from 'lucide-react';
import { enterDemo } from '@/db/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MontraMark } from '@/components/brand/MontraMark';
import { href } from '@/hooks/useRoute';

const POINTS = [
  { icon: Lock, title: 'Private by design', text: 'No account, no login, no cloud. Your records stay in this browser.' },
  { icon: Zap, title: 'Seconds to log', text: 'Tap +, type the amount, press Enter. Your last category is remembered.' },
  { icon: WifiOff, title: 'Works offline', text: 'Install it to your home screen and use it anywhere, even without internet.' },
];

/** First-run screen shown until the first transaction exists. */
export function WelcomeCard({ onAdd, onAddIncome }: { onAdd: () => void; onAddIncome: () => void }) {
  return (
    <div className="space-y-4">
      <Card variant="ink" className="relative overflow-hidden p-7 sm:p-10">
        <MontraMark className="absolute -top-10 -right-10 size-56 rotate-12 opacity-[0.07] sm:size-72" />
        <div className="relative max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] py-1 pr-3 pl-1 text-xs font-medium text-white/80">
            <MontraMark className="size-5 rounded-md" />
            Your money. Your space.
          </span>
          <h2 className="mt-5 text-[30px] leading-[1.1] font-semibold tracking-[-0.035em] text-white sm:text-[40px]">
            Know where your money goes{' '}
            <span className="bg-gradient-to-r from-brand-300 to-accent-300 bg-clip-text text-transparent">
              without handing it to anyone.
            </span>
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/60">
            Add an expense or your income to begin. Budgets, charts and reports build themselves from what you record.
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Button variant="brand" size="lg" icon={<Plus className="size-4" strokeWidth={2.5} />} onClick={onAdd}>
              Add first expense
            </Button>
            <Button size="lg" variant="on-ink" onClick={onAddIncome}>
              Add income
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {POINTS.map((p) => (
          <Card key={p.title} className="p-5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-zinc-950/[0.04] text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-200">
              <p.icon className="size-[18px]" aria-hidden />
            </span>
            <p className="mt-4 text-sm font-semibold">{p.title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">{p.text}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        <Card className="flex items-start gap-3 p-5">
          <HardDrive className="mt-0.5 size-5 shrink-0 text-zinc-500" aria-hidden />
          <div className="text-sm">
            <p className="font-semibold">Remember to back up</p>
            <p className="mt-1 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              Data stays on this device only. Export a backup now and then from{' '}
              <a className="font-medium text-zinc-800 underline underline-offset-2 dark:text-zinc-200" href={href('/settings')}>
                Settings
              </a>
              .
            </p>
          </div>
        </Card>
        <Card className="flex items-start gap-3 p-5">
          <FlaskConical className="mt-0.5 size-5 shrink-0 text-zinc-500" aria-hidden />
          <div className="text-sm">
            <p className="font-semibold">Just looking around?</p>
            <p className="mt-1 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              Open a demo with sample data. It uses a separate store, so nothing mixes with your real records.
            </p>
            <button
              type="button"
              className="mt-2 text-[13px] font-semibold text-zinc-800 underline underline-offset-2 dark:text-zinc-200"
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
