import type { ReactNode } from 'react';
import { AlertTriangle, Check, Database, HardDrive, Lock, X } from 'lucide-react';
import { href } from '@/hooks/useRoute';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/layout/PageHeader';

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300">{icon}</span>
        <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
      </div>
      <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-stone-600 dark:text-stone-300">{children}</div>
    </Card>
  );
}

function Item({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      {ok ? (
        <Check className="mt-1 size-4 shrink-0 text-brand-600 dark:text-brand-400" aria-label="Yes" />
      ) : (
        <X className="mt-1 size-4 shrink-0 text-stone-400" aria-label="No" />
      )}
      <span>{children}</span>
    </li>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Privacy & your data"
        description="Plain answers about where your financial records live and what that means."
      />
      <div className="space-y-4">
        <Section icon={<Database className="size-5" />} title="Where your data is stored">
          <p>
            Everything you enter — transactions, categories, budgets and settings — is saved in your browser’s built-in database
            (IndexedDB) on this device, in this browser profile. Your theme choice is also kept in the browser’s local storage so the
            app opens in the right colours.
          </p>
          <p>
            Nothing is copied anywhere else. Each browser and each device has its own separate copy, and they do not sync.
          </p>
        </Section>

        <Section icon={<Lock className="size-5" />} title="What Montra does not do">
          <ul className="space-y-2">
            <Item ok={false}>No account, sign-up or login.</Item>
            <Item ok={false}>No server or cloud database. Your entries are never uploaded.</Item>
            <Item ok={false}>No analytics, advertising, tracking pixels or third-party scripts.</Item>
            <Item ok={false}>No cookies.</Item>
          </ul>
          <p>
            The installed app blocks connections to any site other than its own, so it has no way to send your records elsewhere. The
            only network traffic is downloading the app’s own files when you first open it or when an update is available. Like any
            website, the host serving those files may see standard request details such as your IP address — but never your financial
            data.
          </p>
        </Section>

        <Section icon={<AlertTriangle className="size-5" />} title="Limits you should know about">
          <p>Keeping data only on your device is private, but it comes with real trade-offs:</p>
          <ul className="space-y-2">
            <Item ok={false}>
              <strong className="font-semibold text-stone-800 dark:text-stone-100">Not encrypted by the app.</strong> Anyone who can use
              your unlocked device and browser profile can open Montra and see your records. Browser extensions with permission to read
              websites may also be able to read it.
            </Item>
            <Item ok={false}>
              <strong className="font-semibold text-stone-800 dark:text-stone-100">It can be deleted.</strong> Clearing browsing or site
              data, resetting or uninstalling the browser, or losing or resetting the device erases it. Private/incognito windows discard
              it when closed.
            </Item>
            <Item ok={false}>
              <strong className="font-semibold text-stone-800 dark:text-stone-100">Browsers may clear it on their own.</strong> When
              storage is low, browsers can remove website data that is not marked as persistent. Safari may delete data for sites you have
              not used for about a week unless the app is added to your Home Screen.
            </Item>
            <Item ok={false}>
              <strong className="font-semibold text-stone-800 dark:text-stone-100">No recovery.</strong> There is no server copy, so if
              data is lost without a backup, nobody — including us — can restore it.
            </Item>
          </ul>
        </Section>

        <Section icon={<HardDrive className="size-5" />} title="How to protect your records">
          <ul className="space-y-2">
            <Item ok>
              <strong className="font-semibold text-stone-800 dark:text-stone-100">Export a backup regularly</strong> from{' '}
              <a href={href('/settings')} className="font-medium underline underline-offset-2">
                Settings
              </a>
              , for example once a month, and keep the file somewhere safe. Backup files are plain, unencrypted JSON, so treat them like
              any financial document.
            </Item>
            <Item ok>Install Montra to your home screen or desktop. Installed apps are far less likely to have their data cleared.</Item>
            <Item ok>Use “Ask browser to keep data” in Settings to request persistent storage.</Item>
            <Item ok>Lock your device with a PIN, password or biometrics.</Item>
            <Item ok>To move to a new phone or browser, export a backup here and restore it there.</Item>
          </ul>
        </Section>

        <p className="px-1 pb-4 text-sm text-stone-500 dark:text-stone-400">
          You can delete everything at any time with “Clear all data” in Settings.
        </p>
      </div>
    </div>
  );
}
