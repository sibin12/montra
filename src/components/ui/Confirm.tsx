import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Sheet } from './Sheet';
import { Button } from './Button';
import { TextInput } from './Field';

interface ConfirmOptions {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  tone?: 'danger' | 'default';
  /** When set, the user must type this word to enable the confirm button. */
  typeToConfirm?: string;
}

const ConfirmContext = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null);

/** Promise-based confirmation dialog: `if (await confirm({...})) doIt()`. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [typed, setTyped] = useState('');
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const confirm = useCallback((o: ConfirmOptions) => {
    setTyped('');
    setOptions(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const finish = (value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  };

  const blocked = Boolean(options?.typeToConfirm) && typed.trim().toUpperCase() !== options?.typeToConfirm?.toUpperCase();

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Sheet
        open={options !== null}
        onClose={() => finish(false)}
        title={options?.title ?? ''}
        initialFocusRef={cancelRef}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button ref={cancelRef} onClick={() => finish(false)}>
              Cancel
            </Button>
            <Button variant={options?.tone === 'danger' ? 'danger' : 'primary'} disabled={blocked} onClick={() => finish(true)}>
              {options?.confirmLabel ?? 'Confirm'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-[15px] leading-relaxed text-stone-600 dark:text-stone-300">
          <div>{options?.message}</div>
          {options?.typeToConfirm && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
                Type <strong className="font-semibold">{options.typeToConfirm}</strong> to confirm
              </span>
              <TextInput
                aria-label={`Type ${options.typeToConfirm} to confirm`}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
              />
            </label>
          )}
        </div>
      </Sheet>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): (o: ConfirmOptions) => Promise<boolean> {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside ConfirmProvider');
  return ctx;
}
