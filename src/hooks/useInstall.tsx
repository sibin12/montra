import { createContext, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { getInstallState, subscribeInstall, type InstallState } from '@/services/install';
import { InstallSheet } from '@/features/install/InstallSheet';

interface InstallApi extends InstallState {
  /** Opens the install sheet (one-tap install or step-by-step guide). */
  open: () => void;
}

const InstallContext = createContext<InstallApi | null>(null);

/** Provides install status to the app and hosts the shared install sheet. */
export function InstallProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribeInstall, getInstallState, getInstallState);
  const [sheetOpen, setSheetOpen] = useState(false);
  const api = useMemo<InstallApi>(() => ({ ...state, open: () => setSheetOpen(true) }), [state]);
  return (
    <InstallContext.Provider value={api}>
      {children}
      <InstallSheet open={sheetOpen} onClose={() => setSheetOpen(false)} state={state} />
    </InstallContext.Provider>
  );
}

export function useInstall(): InstallApi {
  const ctx = useContext(InstallContext);
  if (!ctx) throw new Error('useInstall must be used inside InstallProvider');
  return ctx;
}
