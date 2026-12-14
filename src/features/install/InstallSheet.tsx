import { useState, type ReactNode } from 'react';
import { Check, CircleCheck, Copy, Download, EllipsisVertical, MonitorDown, Share, ShieldCheck, SquarePlus, WifiOff, Zap } from 'lucide-react';
import { promptInstall, type InstallState } from '@/services/install';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { MontraMark } from '@/components/brand/MontraMark';
import { useToast } from '@/components/ui/Toast';

const BENEFITS = [
  { icon: Zap, text: 'Opens full-screen from your home screen, like any app' },
  { icon: WifiOff, text: 'Works offline, anywhere' },
  { icon: ShieldCheck, text: 'Browsers are much less likely to clear an installed app’s data' },
];

/** Install guide: one-tap install where the browser supports it, otherwise clear steps for the platform. */
export function InstallSheet({ open, onClose, state }: { open: boolean; onClose: () => void; state: InstallState }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function install() {
    setBusy(true);
    try {
      const result = await promptInstall();
      if (result === 'accepted') {
        toast({ message: 'Montra is being added to your device' });
        onClose();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Install Montra">
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          <MontraMark className="size-16 rounded-[18px] shadow-elevated" />
          <div>
            <p className="text-[17px] font-semibold tracking-[-0.02em]">Montra</p>
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400">Your money. Your space.</p>
          </div>
        </div>

        {state.status === 'installed' ? (
          <div className="flex items-start gap-3 rounded-2xl border border-brand-500/25 bg-brand-500/[0.07] p-4 text-sm">
            <CircleCheck className="mt-0.5 size-5 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden />
            <p>
              <span className="font-semibold">Montra is installed.</span> Open it from your home screen or app list.
            </p>
          </div>
        ) : (
          <>
            <ul className="space-y-2.5">
              {BENEFITS.map((b) => (
                <li key={b.text} className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-300">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-zinc-950/[0.04] text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-200">
                    <b.icon className="size-4" aria-hidden />
                  </span>
                  {b.text}
                </li>
              ))}
            </ul>

            {state.status === 'prompt' ? (
              <Button variant="brand" size="lg" block loading={busy} icon={<Download className="size-4" />} onClick={() => void install()}>
                Install app
              </Button>
            ) : state.platform === 'ios' ? (
              <Steps
                title="Add to your iPhone or iPad"
                steps={[
                  <>
                    Tap the <strong className="font-semibold">Share</strong> button <InlineIcon icon={<Share className="size-3.5" />} /> in
                    Safari’s toolbar.
                  </>,
                  <>
                    Scroll down and tap <strong className="font-semibold">Add to Home Screen</strong>{' '}
                    <InlineIcon icon={<SquarePlus className="size-3.5" />} />.
                  </>,
                  <>
                    Tap <strong className="font-semibold">Add</strong>. Montra appears on your home screen.
                  </>,
                ]}
                note="Using Chrome on iPhone? Tap the share icon in the address bar, then Add to Home Screen."
              />
            ) : state.platform === 'android' ? (
              <Steps
                title="Add to your Android phone"
                steps={[
                  <>
                    Open the browser menu <InlineIcon icon={<EllipsisVertical className="size-3.5" />} />.
                  </>,
                  <>
                    Tap <strong className="font-semibold">Install app</strong> or <strong className="font-semibold">Add to Home screen</strong>.
                  </>,
                  <>
                    Confirm with <strong className="font-semibold">Install</strong>.
                  </>,
                ]}
                note="If you don’t see Install, open this page in Chrome."
              />
            ) : (
              <Steps
                title="Install on this computer"
                steps={[
                  <>
                    In Chrome or Edge, click the install icon <InlineIcon icon={<MonitorDown className="size-3.5" />} /> at the right of the
                    address bar.
                  </>,
                  <>
                    Or open the browser menu and choose <strong className="font-semibold">Install Montra</strong>. In Safari on Mac, use{' '}
                    <strong className="font-semibold">File → Add to Dock</strong>.
                  </>,
                ]}
              />
            )}

            {state.platform === 'desktop' && <PhoneLink />}
          </>
        )}

        <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          Installing doesn’t create an account or upload anything. Your records stay on the device you install it on, so each phone or
          computer keeps its own copy. Use backup and restore in Settings to move them.
        </p>
      </div>
    </Sheet>
  );
}

function Steps({ title, steps, note }: { title: string; steps: ReactNode[]; note?: string }) {
  return (
    <div className="rounded-2xl bg-zinc-950/[0.03] p-4 dark:bg-white/[0.04]">
      <p className="text-sm font-semibold">{title}</p>
      <ol className="mt-3 space-y-3">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <span className="bg-brand-gradient flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white">
              {i + 1}
            </span>
            <span className="pt-0.5">{s}</span>
          </li>
        ))}
      </ol>
      {note && <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">{note}</p>}
    </div>
  );
}

function InlineIcon({ icon }: { icon: ReactNode }) {
  return (
    <span className="mx-0.5 inline-flex size-6 translate-y-1.5 items-center justify-center rounded-md border border-zinc-950/10 bg-white text-zinc-700 dark:border-white/15 dark:bg-zinc-800 dark:text-zinc-200">
      {icon}
    </span>
  );
}

/** On a computer, show the address to open on a phone. */
function PhoneLink() {
  const url = `${window.location.origin}${window.location.pathname}`;
  const [copied, setCopied] = useState(false);
  const canCopy = typeof navigator !== 'undefined' && Boolean(navigator.clipboard);
  return (
    <div className="rounded-2xl border border-zinc-950/[0.06] p-4 dark:border-white/[0.07]">
      <p className="text-sm font-semibold">On your phone</p>
      <p className="mt-1 text-[13px] text-zinc-500 dark:text-zinc-400">Open this address in Safari (iPhone) or Chrome (Android), then install from there.</p>
      <div className="mt-3 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg bg-zinc-950/[0.04] px-3 py-2 text-[13px] dark:bg-white/[0.06]">{url}</code>
        {canCopy && (
          <Button
            size="sm"
            icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            onClick={() => {
              void navigator.clipboard.writeText(url).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              });
            }}
          >
            {copied ? 'Copied' : 'Copy'}
          </Button>
        )}
      </div>
    </div>
  );
}
