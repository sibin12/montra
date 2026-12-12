import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DayTotal } from '@/services/calculations';
import { formatMoney } from '@/utils/money';
import { formatDayHeading, parseISODate } from '@/utils/dates';
import { ChartTooltip } from './ChartTooltip';

/** Bar per day of spending; the highlighted bar is today. */
export default function DailyBarChart({ days, today, height = 200 }: { days: DayTotal[]; today?: string; height?: number }) {
  const data = days;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap="22%">
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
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
        <Tooltip
          cursor={{ fill: 'var(--chart-cursor)', stroke: 'none' }}
          content={<ChartTooltip labelFormatter={formatDayHeading} />}
        />
        <Bar dataKey="expense" name="Spent" radius={[4, 4, 0, 0]} maxBarSize={24}>
          {data.map((d) => (
            <Cell key={d.date} fill={today && d.date === today ? 'var(--chart-income)' : 'var(--chart-expense)'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
