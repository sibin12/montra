import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { MonthTotal } from '@/services/calculations';
import { formatMoney } from '@/utils/money';
import { formatMonthLong, formatMonthShort } from '@/utils/dates';
import { ChartTooltip } from './ChartTooltip';

/** Income vs expense, side by side, one group per month. */
export default function MonthlyTrendChart({ months, height = 240 }: { months: MonthTotal[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={months} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barGap={3} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
        <XAxis
          dataKey="month"
          tickFormatter={(v: string) => formatMonthShort(v)}
          tick={{ fill: 'var(--chart-muted)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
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
        <Tooltip cursor={{ fill: 'var(--chart-cursor)', stroke: 'none' }} content={<ChartTooltip labelFormatter={formatMonthLong} />} />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
          formatter={(v: string) => <span style={{ color: 'var(--chart-muted)' }}>{v}</span>}
        />
        <Bar dataKey="income" name="Income" fill="var(--chart-income)" radius={[4, 4, 0, 0]} maxBarSize={28} />
        <Bar dataKey="expense" name="Expenses" fill="var(--chart-expense)" radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}
