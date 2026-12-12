# Montra — Your money. Your space.

A private expense tracker.

A local-first personal finance PWA. Track income, expenses and budgets with **no account, no backend and no cloud**: every record lives in the browser's IndexedDB on the user's device.

## Run it

Requires Node 20.19+.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + database tests (Vitest, fake-indexeddb)
npm run build      # type-check + production build into dist/
npm run preview    # serve dist/ locally (service worker active)
```

## Deploy

`dist/` is a fully static site with a relative base path and hash routing, so it works from any static host or sub-folder without rewrites:

- **Netlify / Cloudflare Pages** — build command `npm run build`, publish directory `dist`. `public/_headers` adds a strict Content-Security-Policy and cache headers.
- **GitHub Pages** — `.github/workflows/deploy.yml` tests, builds and deploys `dist/` on every push to `main` (Pages source: GitHub Actions). The CSP comes from the `<meta>` tag the build injects, since Pages cannot set headers.
- Serve over **HTTPS** (or localhost): service workers, install prompts and persistent storage require a secure context.

## Features

- Dashboard: monthly income, expenses, balance, today's spend, daily average, month-end projection, category breakdown, daily chart, recent transactions, budget warnings, backup reminder.
- Quick entry: `+` (or <kbd>N</kbd> on desktop) → type amount → <kbd>Enter</kbd>. Last-used category and payment method are preselected; Undo after saving.
- History: grouped by day with daily totals, search (notes and category names), filters by type/category/date range, sort by date or amount, CSV export of the filtered list.
- Budgets: one overall monthly budget plus per-category budgets that repeat monthly; warnings at a configurable threshold (70/80/90%) and when exceeded.
- Reports: weekly and monthly views, comparison with the previous period, category donut and table, biggest expenses, payment methods, income sources, six-month income vs expense trend.
- Data: JSON backup, validated restore (atomic, replaces everything), CSV export, "clear all data" with typed confirmation, persistent-storage request.
- Custom categories (icon + colour), archive instead of delete when a category is in use.
- Light, dark and system themes. Installable and fully offline after the first load.
- Clearly labelled demo mode with six months of sample data, stored in a **separate database** that is deleted on exit.

## Design system

- **Tokens** live in `src/index.css` (`@theme`): brand emerald → cyan gradient, zinc neutrals, card/sheet radii, layered `shadow-soft` / `shadow-elevated` / `shadow-float` / `shadow-glow`, and utilities `glass`, `surface-ink`, `bg-brand-gradient`, `text-brand-gradient`.
- **Surfaces:** `Card` variants `surface` (translucent elevated panel), `ink` (dark lit hero) and `inset`. Frosted `glass` is reserved for floating chrome (sidebar, header, tab bar, sheets) so scrolling stays smooth on phones.
- **Buttons:** `primary` (ink), `brand` (gradient, one key action per screen), `secondary`, `ghost`, `on-ink`, `danger`.
- **Type:** Inter variable, bundled locally (Latin + Latin Extended for ₹) and precached for offline use.
- **Icon:** the M monogram in `public/favicon.svg` / `components/brand/MontraMark.tsx`; PNG app icons are rendered by `python3 scripts/generate-icons.py` (Pillow) from the same geometry.

## Architecture

```
src/
  types/        Transaction, Category, Budget, AppSettings, BackupFile
  db/           Dexie schema + versioning (database.ts), defaults, data-access layer (repository.ts)
  services/     pure calculations, query/filter logic, validation, backup/restore/CSV, demo data
  hooks/        live IndexedDB queries (useLiveQuery), hash router, theme, selected month
  utils/        money (integer paise), dates (local yyyy-MM-dd), palette, ids, downloads
  components/   ui primitives, layout (sidebar / bottom nav), lazily loaded charts
  features/     dashboard, transactions, budgets, reports, settings, privacy
tests/          money, calculations, database + backup, misc
```

Key decisions:

- **Money is integer paise.** Input is parsed with string arithmetic (`parseAmount`), never `parseFloat`, so sums are exact.
- **Dates are local calendar days** (`yyyy-MM-dd` strings), indexed for fast month-range queries; no UTC off-by-one.
- **No stored totals.** Balances, budgets and reports are computed from transactions on demand.
- **All writes go through `db/repository.ts`**, which validates input and enforces cross-table rules (category type must match, used categories can't be deleted, one budget per category).
- **Schema migrations:** add a new `this.version(n)` block with an `.upgrade()` in `db/database.ts`; backups carry a `formatVersion` and `parseBackup` migrates older files.
- **Privacy hardening:** production builds ship a CSP with `connect-src 'self'`, so the app cannot send data to other origins. No analytics, no cookies, no third-party requests, system fonts only.

## Limitations

- Data is **not encrypted** by the app and is only as safe as the device and browser profile. Anyone with access to the unlocked browser can read it.
- Data can be lost if site data is cleared, the browser evicts storage (Safari: ~7 days without use unless installed to the Home Screen) or the device is lost. Regular JSON backups are the only recovery path.
- No sync between devices or browsers; move data with backup → restore.
- Single currency (INR, ₹). Amounts up to ₹10 crore per transaction.
- Budgets are monthly and recurring; there is no per-month history of budget changes.
- Restore replaces all data; there is no merge.
