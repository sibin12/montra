import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { MonthTotal } from '@/services/calculations';
import { formatMoney } from '@/utils/money';
import { formatMonthLong, formatMonthShort } from '@/utils/dates';
import { ChartTooltip } from './ChartTooltip';
import { useGradientId } from './useGradientId';

/** Income vs expense, side by side, one group per month. */
export default function MonthlyTrendChart({ months, height = 240 }: { months: MonthTotal[]; height?: number }) {
  const income = useGradientId('trend-income');
  const expense = useGradientId('trend-expense');
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={months} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barGap={4} barCategoryGap="28%">
        <defs>
          <linearGradient id={income} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--chart-income-2)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--chart-income)' }} />
          </linearGradient>
          <linearGradient id={expense} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--chart-expense)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--chart-expense-2)' }} stopOpacity={0.75} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="2 4" />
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
        <Tooltip cursor={{ fill: 'var(--chart-cursor)', stroke: 'none', radius: 6 }} content={<ChartTooltip labelFormatter={formatMonthLong} />} />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
          formatter={(v: string) => <span style={{ color: 'var(--chart-muted)' }}>{v}</span>}
        />
        <Bar dataKey="income" name="Income" fill={`url(#${income})`} radius={[6, 6, 2, 2]} maxBarSize={26} />
        <Bar dataKey="expense" name="Expenses" fill={`url(#${expense})`} radius={[6, 6, 2, 2]} maxBarSize={26} />
      </BarChart>
    </ResponsiveContainer>
  );
}
