import { useEffect, type ReactNode } from 'react';
import {
  ChartPie,
  Download,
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
import { MontraLogo } from '@/components/brand/MontraMark';
import { useInstall } from '@/hooks/useInstall';
import { cn } from '@/components/ui/cn';

interface NavItem {
  path: RoutePath;
  label: string;
  short: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { path: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { path: '/transactions', label: 'Transactions', short: 'History', icon: ReceiptText },
  { path: '/budgets', label: 'Budgets', short: 'Budgets', icon: Wallet },
  { path: '/reports', label: 'Reports', short: 'Reports', icon: ChartPie },
  { path: '/settings', label: 'Settings', short: 'Settings', icon: Settings },
];

function DemoBanner() {
  if (!isDemoMode()) return null;
  return (
    <div className="relative z-20 flex items-center justify-center gap-3 border-b border-amber-500/20 bg-amber-100/90 px-4 py-2 text-[13px] text-amber-900 backdrop-blur lg:mt-3 lg:mr-3 lg:ml-[17.5rem] lg:rounded-2xl lg:border dark:bg-amber-500/15 dark:text-amber-200">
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

/** "N" opens quick add from anywhere (when not typing and no dialog is open). */
function useQuickAddShortcut(open: () => void) {
  // `open` must be stable (it is: the editor API is memoised).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'n' && e.key !== 'N') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      open();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
}

/** Responsive frame: floating glass sidebar on desktop; glass header + floating tab bar on phones. */
export function AppShell({ children }: { children: ReactNode }) {
  const { path } = useRoute();
  const editor = useTransactionEditor();
  useQuickAddShortcut(editor.openNew);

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

      <Sidebar path={path} onAdd={() => editor.openNew('expense')} />
      <MobileHeader path={path} />

      <main id="main" tabIndex={-1} className="outline-none lg:pl-[17.5rem]">
        <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-36 sm:px-6 lg:px-10 lg:pt-12 lg:pb-16">{children}</div>
      </main>

      <BottomBar path={path} onAdd={() => editor.openNew('expense')} />
    </div>
  );
}

function Sidebar({ path, onAdd }: { path: RoutePath; onAdd: () => void }) {
  return (
    <aside className="glass fixed inset-y-3 left-3 z-30 hidden w-64 flex-col rounded-[1.75rem] border border-zinc-950/[0.06] px-3.5 py-5 shadow-elevated lg:flex dark:border-white/[0.07]">
      <a href={href('/')} className="rounded-xl px-2 py-1" aria-label="Montra home">
        <MontraLogo tagline />
      </a>

      <button
        type="button"
        onClick={onAdd}
        className="bg-brand-gradient mt-7 flex h-11 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-white shadow-glow transition-all hover:brightness-[1.06] active:scale-[0.985]"
      >
        <Plus className="size-4" strokeWidth={2.5} aria-hidden />
        Add transaction
        <kbd className="ml-1 rounded-md bg-white/20 px-1.5 text-[11px] font-semibold text-white/90">N</kbd>
      </button>

      <nav className="mt-6 flex flex-col gap-1" aria-label="Main">
        <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-[0.08em] text-zinc-400 uppercase dark:text-zinc-500">Menu</p>
        {NAV.map((item) => {
          const active = path === item.path;
          return (
            <a
              key={item.path}
              href={href(item.path)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-all',
                active
                  ? 'bg-white text-zinc-950 shadow-[0_1px_2px_rgb(9_9_11/0.06),0_4px_12px_-4px_rgb(9_9_11/0.12)] dark:bg-white/10 dark:text-white dark:shadow-none'
                  : 'text-zinc-500 hover:bg-zinc-950/[0.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100',
              )}
            >
              <item.icon
                className={cn(
                  'size-[18px] transition-colors',
                  active ? 'text-brand-600 dark:text-brand-400' : 'text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300',
                )}
                strokeWidth={active ? 2.25 : 2}
                aria-hidden
              />
              {item.label}
            </a>
          );
        })}
      </nav>

      <SidebarInstall />

      <a
        href={href('/privacy')}
        aria-current={path === '/privacy' ? 'page' : undefined}
        className="mt-3 flex items-start gap-3 rounded-2xl border border-zinc-950/[0.06] bg-white/60 p-3.5 text-xs leading-relaxed text-zinc-500 transition-colors hover:bg-white/90 hover:text-zinc-700 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-200"
      >
        <span className="bg-brand-gradient mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg text-white">
          <Lock className="size-3.5" aria-hidden />
        </span>
        <span>
          <span className="block font-semibold text-zinc-800 dark:text-zinc-100">Stored on this device</span>
          No account, no cloud. See how your data is kept →
        </span>
      </a>
    </aside>
  );
}

/** Sidebar entry for installing the app; hidden once installed. */
function SidebarInstall() {
  const install = useInstall();
  if (install.status === 'installed') return <div className="mt-auto" />;
  return (
    <button
      type="button"
      onClick={install.open}
      className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium text-zinc-500 transition-colors hover:bg-zinc-950/[0.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100"
    >
      <Download className="size-[18px] text-zinc-400" aria-hidden />
      Install app
    </button>
  );
}

/** Compact install button for the phone header; hidden once installed. */
function HeaderInstall() {
  const install = useInstall();
  if (install.status === 'installed') return null;
  return (
    <button
      type="button"
      onClick={install.open}
      className="bg-brand-gradient mr-1 flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-white shadow-glow active:scale-95"
    >
      <Download className="size-3.5" strokeWidth={2.5} aria-hidden />
      Install
    </button>
  );
}

function MobileHeader({ path }: { path: RoutePath }) {
  return (
    <header className="glass pt-safe sticky top-0 z-30 border-b border-zinc-950/[0.05] lg:hidden dark:border-white/[0.06]">
      <div className="flex h-14 items-center justify-between px-4">
        <a href={href('/')} aria-label="Montra home" className="rounded-xl">
          <MontraLogo />
        </a>
        <div className="flex items-center gap-1">
          <HeaderInstall />
          <a
            href={href('/privacy')}
            aria-label="Privacy"
            aria-current={path === '/privacy' ? 'page' : undefined}
            className={cn(
              'flex size-10 items-center justify-center rounded-xl hover:bg-zinc-950/[0.05] dark:hover:bg-white/[0.07]',
              path === '/privacy' ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400',
            )}
          >
            <ShieldCheck className="size-5" />
          </a>
          <a
            href={href('/settings')}
            aria-label="Settings"
            aria-current={path === '/settings' ? 'page' : undefined}
            className={cn(
              'flex size-10 items-center justify-center rounded-xl hover:bg-zinc-950/[0.05] dark:hover:bg-white/[0.07]',
              path === '/settings' ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400',
            )}
          >
            <Settings className="size-5" />
          </a>
        </div>
      </div>
    </header>
  );
}

function BottomBar({ path, onAdd }: { path: RoutePath; onAdd: () => void }) {
  return (
    <nav
      aria-label="Main"
      className="glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-md rounded-[1.6rem] border border-zinc-950/[0.06] shadow-float lg:hidden dark:border-white/[0.08]"
    >
      <div className="grid h-[4.25rem] grid-cols-5 items-center px-1">
        {NAV.slice(0, 2).map((item) => (
          <BottomLink key={item.path} item={item} active={path === item.path} />
        ))}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onAdd}
            aria-label="Add transaction"
            className="bg-brand-gradient -mt-9 flex size-[3.75rem] items-center justify-center rounded-[1.35rem] text-white shadow-glow ring-4 ring-[var(--app-bg)] transition-transform active:scale-95"
          >
            <Plus className="size-7" strokeWidth={2.5} />
          </button>
        </div>
        {NAV.slice(2, 4).map((item) => (
          <BottomLink key={item.path} item={item} active={path === item.path} />
        ))}
      </div>
    </nav>
  );
}

function BottomLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <a
      href={href(item.path)}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex flex-col items-center gap-1 py-2 text-[11px] font-medium transition-colors',
        active ? 'text-zinc-950 dark:text-white' : 'text-zinc-400 dark:text-zinc-500',
      )}
    >
      <item.icon
        className={cn('size-[22px]', active && 'text-brand-600 dark:text-brand-400')}
        strokeWidth={active ? 2.25 : 1.75}
        aria-hidden
      />
      {item.short}
      {active && <span className="bg-brand-gradient absolute -bottom-0.5 h-1 w-5 rounded-full" aria-hidden />}
    </a>
  );
}
