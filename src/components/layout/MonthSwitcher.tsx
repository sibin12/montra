import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMonth } from '@/hooks/useMonth';
import { currentMonthKey, formatMonthLong } from '@/utils/dates';
import { IconButton } from '@/components/ui/Button';

export function MonthSwitcher() {
  const { month, prev, next, setMonth, isCurrent } = useMonth();
  return (
    <div className="flex items-center gap-1">
      <IconButton label="Previous month" onClick={prev} size="sm">
        <ChevronLeft className="size-5" />
      </IconButton>
      <span className="min-w-[8.5rem] text-center text-[15px] font-semibold tracking-tight tabular" aria-live="polite">
        {formatMonthLong(month)}
      </span>
      <IconButton label="Next month" onClick={next} size="sm">
        <ChevronRight className="size-5" />
      </IconButton>
      {!isCurrent && (
        <button
          type="button"
          onClick={() => setMonth(currentMonthKey())}
          className="ml-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
        >
          This month
        </button>
      )}
    </div>
  );
}
