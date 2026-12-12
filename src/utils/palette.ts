/**
 * Category colour palette. Each entry gives a solid colour (charts, dots) and
 * Tailwind classes for a soft tinted icon tile in light and dark themes.
 * Classes are written out in full so Tailwind's scanner keeps them.
 */
export interface PaletteEntry {
  key: string;
  label: string;
  hex: string;
  tile: string;
}

export const PALETTE: PaletteEntry[] = [
  { key: 'emerald', label: 'Emerald', hex: '#059669', tile: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  { key: 'teal', label: 'Teal', hex: '#0d9488', tile: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300' },
  { key: 'sky', label: 'Sky', hex: '#0284c7', tile: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
  { key: 'indigo', label: 'Indigo', hex: '#4f46e5', tile: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' },
  { key: 'violet', label: 'Violet', hex: '#7c3aed', tile: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' },
  { key: 'pink', label: 'Pink', hex: '#db2777', tile: 'bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300' },
  { key: 'rose', label: 'Rose', hex: '#e11d48', tile: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
  { key: 'orange', label: 'Orange', hex: '#ea580c', tile: 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300' },
  { key: 'amber', label: 'Amber', hex: '#d97706', tile: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  { key: 'lime', label: 'Lime', hex: '#65a30d', tile: 'bg-lime-50 text-lime-700 dark:bg-lime-500/15 dark:text-lime-300' },
  { key: 'stone', label: 'Stone', hex: '#78716c', tile: 'bg-stone-100 text-stone-700 dark:bg-stone-500/20 dark:text-stone-300' },
];

const BY_KEY = new Map(PALETTE.map((p) => [p.key, p]));
const FALLBACK = PALETTE[PALETTE.length - 1] as PaletteEntry;

export function paletteFor(key: string): PaletteEntry {
  return BY_KEY.get(key) ?? FALLBACK;
}
