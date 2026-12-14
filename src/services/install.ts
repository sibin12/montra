/*
 * Install-to-home-screen support.
 *
 * Chromium browsers (Android Chrome, Samsung Internet, desktop Chrome/Edge)
 * fire `beforeinstallprompt` once, often before React mounts, so it is
 * captured here at import time and replayed when the user taps "Install".
 * Safari on iPhone/iPad has no prompt API: users add the app from the Share
 * menu, so the UI shows step-by-step instructions instead.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallPlatform = 'ios' | 'android' | 'desktop';

/**
 * - `installed`: running as the installed app (or just installed).
 * - `prompt`: the browser offers a one-tap install.
 * - `manual`: must be added from the browser menu (iPhone Safari, Firefox, …).
 */
export type InstallStatus = 'installed' | 'prompt' | 'manual';

export interface InstallState {
  status: InstallStatus;
  platform: InstallPlatform;
}

let deferred: BeforeInstallPromptEvent | null = null;
let justInstalled = false;
const listeners = new Set<() => void>();
let snapshot: InstallState = compute();

/** Works out where install instructions should point. Pure, for testing. */
export function detectPlatform(ua: string, maxTouchPoints: number): InstallPlatform {
  // iPadOS reports itself as a Mac; touch support gives it away.
  const iPadOS = /Macintosh/.test(ua) && maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || iPadOS) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches;
}

function compute(): InstallState {
  const platform = typeof navigator === 'undefined' ? 'desktop' : detectPlatform(navigator.userAgent, navigator.maxTouchPoints);
  if (justInstalled || isStandalone()) return { status: 'installed', platform };
  return { status: deferred ? 'prompt' : 'manual', platform };
}

function update(): void {
  const next = compute();
  if (next.status !== snapshot.status || next.platform !== snapshot.platform) {
    snapshot = next;
    listeners.forEach((l) => l());
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    // Keep the browser's mini-infobar from appearing; we offer our own button.
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    update();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    justInstalled = true;
    update();
  });
  window.matchMedia('(display-mode: standalone)').addEventListener('change', update);
}

export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getInstallState(): InstallState {
  return snapshot;
}

/** Shows the browser's install dialog. Only works while status is `prompt`. */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const event = deferred;
  if (!event) return 'unavailable';
  // A prompt event can only be used once.
  deferred = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  if (outcome === 'accepted') justInstalled = true;
  update();
  return outcome;
}
