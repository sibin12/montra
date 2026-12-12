import { useEffect, type ReactNode } from 'react';
import {
  ChartPie,
  FlaskConical,
  LayoutDashboard,
  Lock,
  Plus,
  ReceiptText,
  Settings,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { href, useRoute, type RoutePath } from '@/hooks/useRoute';
import { exitDemo, isDemoMode } from '@/db/database';
import { useTransactionEditor } from '@/features/transactions/TransactionEditor';
import { cn } from '@/components/ui/cn';

interface NavItem {
  path: RoutePath;
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/transactions', label: 'Transactions', icon: ReceiptText },
  { path: '/budgets', label: 'Budgets', icon: Wallet },
  { path: '/reports', label: 'Reports', icon: ChartPie },
  { path: '/settings', label: 'Settings', icon: Settings },
];

function Logo() {
  return (
    <a href={href('/')} className="flex items-center gap-2.5 rounded-lg" aria-label="Montra home">
      <span className="flex size-8 items-center justify-center rounded-[10px] bg-stone-900 text-[15px] font-bold text-white dark:bg-stone-100 dark:text-stone-900">
        ₹
      </span>
      <span className="text-[17px] font-semibold tracking-tight">Montra</span>
    </a>
  );
}

function DemoBanner() {
  if (!isDemoMode()) return null;
  return (
    <div className="flex items-center justify-center gap-3 bg-amber-100 px-4 py-2 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
      <FlaskConical className="size-4 shrink-0" aria-hidden />
      <span>
        <strong className="font-semibold">Demo mode</strong> — sample data only. Your real records are untouched.
      </span>
      <button
        type="button"
        className="rounded-md px-2 py-0.5 font-semibold underline underline-offset-2 hover:bg-amber-200/60 dark:hover:bg-amber-500/20"
        onClick={() => void exitDemo()}
      >
        Exit demo
      </button>
    </div>
  );
}

/** Responsive frame: sidebar on desktop, compact header + bottom tabs on phones. */
export function AppShell({ children }: { children: ReactNode }) {
  const { path } = useRoute();
  const editor = useTransactionEditor();

  // "N" opens quick add from anywhere (when not typing and no dialog is open).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'n' && e.key !== 'N') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      editor.openNew('expense');
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editor]);

  return (
    <div className="min-h-dvh">
      <DemoBanner />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:shadow"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-200/80 bg-white/70 px-4 py-6 backdrop-blur lg:flex dark:border-stone-800 dark:bg-stone-950/70">
        <div className="px-2">
          <Logo />
          <p className="mt-2 pl-[42px] text-xs text-stone-500 dark:text-stone-400">Your money. Your space.</p>
        </div>
        <button
          type="button"
          onClick={() => editor.openNew('expense')}
          className="mt-7 flex h-11 items-center justify-center gap-2 rounded-xl bg-stone-900 text-sm font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
        >
          <Plus className="size-4" aria-hidden />
          Add transaction
          <kbd className="ml-1 rounded border border-white/20 px-1.5 text-[11px] font-medium text-white/60 dark:border-stone-900/20 dark:text-stone-500">
            N
          </kbd>
        </button>
        <nav className="mt-6 flex flex-col gap-0.5" aria-label="Main">
          {NAV.map((item) => {
            const active = path === item.path;
            return (
              <a
                key={item.path}
                href={href(item.path)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-stone-100 text-stone-900 dark:bg-stone-800/80 dark:text-stone-50'
                    : 'text-stone-500 hover:bg-stone-50 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-900 dark:hover:text-stone-100',
                )}
              >
                <item.icon className="size-[18px]" aria-hidden />
                {item.label}
              </a>
            );
          })}
        </nav>
        <div className="mt-auto space-y-3">
          <a
            href={href('/privacy')}
            aria-current={path === '/privacy' ? 'page' : undefined}
            className="flex items-start gap-3 rounded-xl border border-stone-200/80 p-3 text-xs leading-relaxed text-stone-500 transition-colors hover:border-stone-300 hover:text-stone-700 dark:border-stone-800 dark:text-stone-400 dark:hover:border-stone-700 dark:hover:text-stone-200"
          >
            <Lock className="mt-0.5 size-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden />
            <span>
              <span className="block font-semibold text-stone-700 dark:text-stone-200">Stored on this device</span>
              No account, no cloud. How your data is kept →
            </span>
          </a>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-stone-200/70 bg-stone-50/85 backdrop-blur-md lg:hidden dark:border-stone-800/70 dark:bg-stone-950/85">
        <div className="flex h-14 items-center justify-between px-4">
          <Logo />
          <div className="flex items-center gap-1">
            <a
              href={href('/privacy')}
              aria-label="Privacy"
              className="flex size-10 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
            >
              <ShieldCheck className="size-5" />
            </a>
            <a
              href={href('/settings')}
              aria-label="Settings"
              className={cn(
                'flex size-10 items-center justify-center rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800',
                path === '/settings' ? 'text-stone-900 dark:text-stone-100' : 'text-stone-500 dark:text-stone-400',
              )}
            >
              <Settings className="size-5" />
            </a>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="outline-none lg:pl-64">
        <div className="mx-auto w-full max-w-5xl px-4 pt-5 pb-32 sm:px-6 lg:px-10 lg:pt-10 lg:pb-16">{children}</div>
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-stone-200/80 bg-white/90 backdrop-blur-md lg:hidden dark:border-stone-800 dark:bg-stone-950/90"
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center">
          {NAV.slice(0, 2).map((item) => (
            <BottomLink key={item.path} item={item} active={path === item.path} />
          ))}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => editor.openNew('expense')}
              aria-label="Add transaction"
              className="-mt-6 flex size-14 items-center justify-center rounded-2xl bg-stone-900 text-white shadow-lg shadow-stone-900/20 transition-transform active:scale-95 dark:bg-stone-100 dark:text-stone-900"
            >
              <Plus className="size-6" strokeWidth={2.5} />
            </button>
          </div>
          {NAV.slice(2, 4).map((item) => (
            <BottomLink key={item.path} item={item} active={path === item.path} />
          ))}
        </div>
      </nav>
    </div>
  );
}

function BottomLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <a
      href={href(item.path)}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex flex-col items-center gap-1 py-2 text-[11px] font-medium transition-colors',
        active ? 'text-stone-900 dark:text-stone-50' : 'text-stone-400 dark:text-stone-500',
      )}
    >
      <item.icon className="size-[22px]" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
      {item.label === 'Transactions' ? 'History' : item.label === 'Dashboard' ? 'Home' : item.label}
    </a>
  );
}
