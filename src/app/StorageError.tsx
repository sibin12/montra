/** Shown when IndexedDB cannot be opened (some private-browsing modes, blocked storage, full disk). */
export function StorageError({ detail }: { detail: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="max-w-md rounded-2xl border border-zinc-950/[0.08] bg-white p-6 dark:border-white/[0.06] dark:bg-zinc-900 shadow-elevated">
        <h1 className="text-lg font-semibold">Montra can’t open its storage</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300">
          This browser is blocking the on-device database Montra uses to save your records. This usually happens in some private or
          incognito windows, when site storage is disabled in browser settings, or when the device is out of space.
        </p>
        <p className="mt-2 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300">
          Try a normal browser window, allow site data for this page, or free up space, then reload.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 h-10 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Reload
        </button>
        <p className="mt-4 text-xs break-words text-zinc-400">{detail}</p>
      </div>
    </div>
  );
}
