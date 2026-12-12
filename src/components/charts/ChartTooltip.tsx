import { formatMoney } from '@/utils/money';

interface Row {
  name?: string | number;
  value?: number | string | Array<number | string>;
  color?: string;
  dataKey?: string | number;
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
    <div className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-stone-700 dark:bg-stone-900">
      {label !== undefined && (
        <p className="mb-1 font-semibold text-stone-900 dark:text-stone-100">
          {labelFormatter ? labelFormatter(String(label)) : String(label)}
        </p>
      )}
      {payload.map((row) => (
        <p key={String(row.dataKey ?? row.name)} className="flex items-center gap-2 text-stone-600 dark:text-stone-300">
          <span className="size-2 rounded-full" style={{ background: row.color }} aria-hidden />
          <span className="capitalize">{row.name}</span>
          <span className="ml-auto pl-3 font-semibold tabular text-stone-900 dark:text-stone-100">
            {formatMoney(Number(row.value ?? 0))}
          </span>
        </p>
      ))}
    </div>
  );
}
