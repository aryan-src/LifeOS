'use client';

import React from 'react';
import type { WeeklySpendDay } from '@/lib/finances/derived';
import { EmptyState } from '@/components/ui/empty-state';
import { Last7DaysChart } from '@/components/expenses/last-7-days-chart';
import { BarChart3 } from 'lucide-react';

interface ExpensesPaceChartProps {
  weeklyDays: WeeklySpendDay[];
  safeDailyPace: number;
  paceStatusText: string;
  currencySymbol: string;
  previousWeekTotal?: number;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function ExpensesPaceChart({
  weeklyDays,
  safeDailyPace,
  paceStatusText,
  currencySymbol,
  previousWeekTotal,
}: ExpensesPaceChartProps) {
  const days = weeklyDays.slice(-7);
  const sevenDayTotal = days.reduce((sum, d) => sum + (Number(d.spent) || 0), 0);
  const dailyAvg = days.length > 0 ? sevenDayTotal / days.length : 0;

  const hasWeekDelta =
    typeof previousWeekTotal === 'number' && previousWeekTotal > 0;
  const weekDeltaPct = hasWeekDelta
    ? Math.abs(((sevenDayTotal - previousWeekTotal!) / previousWeekTotal!) * 100).toFixed(1)
    : null;
  const isLowerThanLastWeek = hasWeekDelta && sevenDayTotal <= previousWeekTotal!;

  return (
    <article
      className="h-full border rounded-2xl shadow-sm flex flex-col overflow-hidden"
      data-purpose="expenses-pace-chart"
    >
      {/* Forest Green Card Header */}
      <div
        data-purpose="expenses-forest-header"
        className="px-4 py-2 flex items-center justify-between gap-2 shrink-0"
      >
        <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
          Last 7 days
        </h2>
        <span
          className="font-mono text-[11px] leading-4 tabular-nums"
          style={LINING_NUMS_STYLE}
        >
          {`Daily avg: ${currencySymbol}${Math.round(dailyAvg).toLocaleString('en-IN')}`}
        </span>
      </div>

      <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-3">
        {/* Weekly Summary Strip */}
        <div
          className="border-b fin-hairline pb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] leading-4 tabular-nums"
          style={LINING_NUMS_STYLE}
        >
          <span className="text-on-surface-variant">
            This Week:{' '}
            <strong className="text-on-surface font-semibold">
              {`${currencySymbol}${Math.round(sevenDayTotal).toLocaleString('en-IN')}`}
            </strong>
          </span>

          {hasWeekDelta && weekDeltaPct !== null ? (
            <span
              className={
                isLowerThanLastWeek ? 'fin-text-primary font-medium' : 'fin-text-peach font-medium'
              }
            >
              {isLowerThanLastWeek ? '↓' : '↑'} {weekDeltaPct}% vs last week
            </span>
          ) : (
            <span className="text-on-surface-variant">
              {safeDailyPace > 0 ? paceStatusText : 'Pace untracked'}
            </span>
          )}
        </div>

        {days.length === 0 ? (
          <EmptyState
            compact={true}
            icon={<BarChart3 className="h-5 w-5" />}
            title="No 7-day spending history yet"
            description="Log expenses to compare daily pace against your daily limit."
            className="border-none bg-transparent"
          />
        ) : (
          <Last7DaysChart
            days={days}
            safeDailyPace={safeDailyPace}
            currencySymbol={currencySymbol}
          />
        )}
      </div>
    </article>
  );
}
