import { lazy, Suspense, type ComponentProps } from 'react';
import { Skeleton } from '@/components/ui/EmptyState';

/*
 * Charts are code-split: Recharts is the largest dependency, so it loads after
 * the first paint and the app shell stays fast on slow phones.
 */
const DailyBarChartLazy = lazy(() => import('./DailyBarChart'));
const MonthlyTrendChartLazy = lazy(() => import('./MonthlyTrendChart'));
const CategoryDonutLazy = lazy(() => import('./CategoryDonut'));

function Fallback() {
  return <Skeleton className="h-full w-full" />;
}

export function DailyBarChart(props: ComponentProps<typeof DailyBarChartLazy>) {
  const h = props.height ?? 200;
  return (
    <Suspense fallback={<div style={{ height: h }}><Fallback /></div>}>
      <DailyBarChartLazy {...props} />
    </Suspense>
  );
}

export function MonthlyTrendChart(props: ComponentProps<typeof MonthlyTrendChartLazy>) {
  const h = props.height ?? 240;
  return (
    <Suspense fallback={<div style={{ height: h }}><Fallback /></div>}>
      <MonthlyTrendChartLazy {...props} />
    </Suspense>
  );
}

export function CategoryDonut(props: ComponentProps<typeof CategoryDonutLazy>) {
  const h = props.height ?? 200;
  return (
    <Suspense fallback={<div style={{ height: h }}><Fallback /></div>}>
      <CategoryDonutLazy {...props} />
    </Suspense>
  );
}

export type { DonutSlice } from './CategoryDonut';
