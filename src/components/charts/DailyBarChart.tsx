import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DayTotal } from '@/services/calculations';
import { formatMoney } from '@/utils/money';
import { formatDayHeading, parseISODate } from '@/utils/dates';
import { ChartTooltip } from './ChartTooltip';
import { useGradientId } from './useGradientId';

/** Bar per day of spending; today's bar uses the brand gradient. */
export default function DailyBarChart({ days, today, height = 200 }: { days: DayTotal[]; today?: string; height?: number }) {
  const ink = useGradientId('bar-ink');
  const brand = useGradientId('bar-brand');
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={days} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap="24%">
        <defs>
          <linearGradient id={ink} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--chart-expense)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--chart-expense-2)' }} stopOpacity={0.75} />
          </linearGradient>
          <linearGradient id={brand} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--chart-income-2)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--chart-income)' }} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="2 4" />
        <XAxis
          dataKey="date"
          tickFormatter={(v: string) => String(parseISODate(v).getDate())}
          tick={{ fill: 'var(--chart-muted)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
          minTickGap={8}
        />
        <YAxis
          tickFormatter={(v: number) => formatMoney(v, { compact: true })}
          // Whole rupees, and at least a ₹100 scale so empty charts don't show ₹0.01 ticks.
          allowDecimals={false}
          domain={[0, (dataMax: number) => Math.max(dataMax, 10_000)]}
          tick={{ fill: 'var(--chart-muted)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={52}
        />
        <Tooltip cursor={{ fill: 'var(--chart-cursor)', stroke: 'none', radius: 6 }} content={<ChartTooltip labelFormatter={formatDayHeading} />} />
        <Bar dataKey="expense" name="Spent" radius={[6, 6, 2, 2]} maxBarSize={22}>
          {days.map((d) => (
            <Cell key={d.date} fill={`url(#${today && d.date === today ? brand : ink})`} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
