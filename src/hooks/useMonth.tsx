import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { MonthKey } from '@/types';
import { currentMonthKey, shiftMonth } from '@/utils/dates';

interface MonthContextValue {
  month: MonthKey;
  setMonth: (m: MonthKey) => void;
  next: () => void;
  prev: () => void;
  isCurrent: boolean;
}

const MonthContext = createContext<MonthContextValue | null>(null);

/** The month being viewed, shared by the dashboard, history and budgets. */
export function MonthProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState<MonthKey>(currentMonthKey);
  const value = useMemo<MonthContextValue>(
    () => ({
      month,
      setMonth,
      next: () => setMonth((m) => shiftMonth(m, 1)),
      prev: () => setMonth((m) => shiftMonth(m, -1)),
      isCurrent: month === currentMonthKey(),
    }),
    [month],
  );
  return <MonthContext.Provider value={value}>{children}</MonthContext.Provider>;
}

export function useMonth(): MonthContextValue {
  const ctx = useContext(MonthContext);
  if (!ctx) throw new Error('useMonth must be used inside MonthProvider');
  return ctx;
}
