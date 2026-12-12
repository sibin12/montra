import { useEffect } from 'react';
import type { ThemePreference } from '@/types';

const STORAGE_KEY = 'montra:theme';

/** Applies the theme preference to <html> and keeps it in sync with the OS when set to "system". */
export function useApplyTheme(pref: ThemePreference | undefined): void {
  useEffect(() => {
    if (!pref) return;
    try {
      localStorage.setItem(STORAGE_KEY, pref);
    } catch {
      /* storage may be unavailable in private modes; the theme still applies */
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = pref === 'dark' || (pref === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
        m.setAttribute('content', dark ? '#0c0a09' : '#fafaf9');
      });
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [pref]);
}
