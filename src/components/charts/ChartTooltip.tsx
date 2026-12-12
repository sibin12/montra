import { formatMoney } from '@/utils/money';

interface Row {
  name?: string | number;
  value?: number | string | Array<number | string>;
  color?: string;
  dataKey?: string | number;
}

/** Series drawn with gradients report `url(#…)` as their colour; use the solid theme colour instead. */
function dotColor(row: Row): string | undefined {
  if (row.dataKey === 'income') return 'var(--chart-income)';
  if (row.dataKey === 'expense') return 'var(--chart-expense)';
  return row.color;
}

/** Shared tooltip body for Recharts charts (amounts in paise). */
export function ChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
}: {
  active?: boolean;
  payload?: readonly Row[];
  label?: string | number;
  labelFormatter?: (label: string) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-zinc-950/[0.06] bg-white/90 px-3 py-2 text-xs shadow-elevated backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/90">
      {label !== undefined && (
        <p className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100">
          {labelFormatter ? labelFormatter(String(label)) : String(label)}
        </p>
      )}
      {payload.map((row) => (
        <p key={String(row.dataKey ?? row.name)} className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
          <span className="size-2 rounded-full" style={{ background: dotColor(row) }} aria-hidden />
          <span className="capitalize">{row.name}</span>
          <span className="ml-auto pl-3 font-semibold tabular text-zinc-900 dark:text-zinc-100">
            {formatMoney(Number(row.value ?? 0))}
          </span>
        </p>
      ))}
    </div>
  );
}
