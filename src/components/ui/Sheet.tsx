import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Button';
import { cn } from './cn';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'md' | 'lg';
  /** Element to focus on open; otherwise the first `[data-autofocus]` element, else the close button. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Modal built on the native <dialog>: focus trapping, Escape and the top
 * layer come for free. Slides up as a bottom sheet on phones and shows as a
 * centred panel on larger screens.
 */
export function Sheet({ open, onClose, title, children, footer, size = 'md', initialFocusRef }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // showModal() focuses the first focusable element (the close button);
      // move focus to the requested field instead, once the content has rendered.
      requestAnimationFrame(() => {
        const target = initialFocusRef?.current ?? dialog.querySelector<HTMLElement>('[data-autofocus]');
        target?.focus();
      });
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, initialFocusRef]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop lands on the <dialog> element itself.
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        'm-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-white p-0 text-stone-900 shadow-2xl open:animate-sheet-up dark:bg-stone-900 dark:text-stone-100',
        'sm:m-auto sm:rounded-2xl',
        size === 'lg' ? 'sm:max-w-xl' : 'sm:max-w-md',
      )}
    >
      {open && (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-stone-200 sm:hidden dark:bg-stone-700" aria-hidden />
          <header className="flex items-center justify-between gap-3 px-5 pt-3 pb-2 sm:pt-5">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            <IconButton label="Close" onClick={onClose} size="sm">
              <X className="size-5" />
            </IconButton>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
          {footer && (
            <footer className="border-t border-stone-100 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-stone-800">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
