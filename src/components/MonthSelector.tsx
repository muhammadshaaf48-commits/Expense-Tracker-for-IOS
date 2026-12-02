import React from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthTitle, getCurrentMonthKey, shiftMonthKey } from '../utils/date';

interface MonthSelectorProps {
  selectedMonth: string;
  onChange: (nextMonth: string) => void;
}

export const MonthSelector: React.FC<MonthSelectorProps> = ({ selectedMonth, onChange }) => {
  const isCurrentMonth = selectedMonth === getCurrentMonthKey();

  return (
    <div className="flex items-center justify-between gap-2 px-2 py-1.5 bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl">
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(selectedMonth, -1))}
        aria-label="Previous month"
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#14213D] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={() => onChange(getCurrentMonthKey())}
        className="min-h-[44px] px-3 flex items-center justify-center gap-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
        aria-label={`Selected month ${formatMonthTitle(selectedMonth)}. Tap to return to current month.`}
      >
        <Calendar className="w-4 h-4 text-[#2563EB] shrink-0" />
        <span className="font-display text-sm font-semibold text-[#14213D] dark:text-[#F8FAFC]">
          {formatMonthTitle(selectedMonth)}
        </span>
        {!isCurrentMonth && (
          <span className="text-xs font-medium text-[#2563EB]">· Today</span>
        )}
      </button>

      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(selectedMonth, 1))}
        aria-label="Next month"
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#14213D] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
};
