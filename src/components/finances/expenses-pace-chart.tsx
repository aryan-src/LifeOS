'use client';

import React from 'react';
import type { WeeklySpendDay } from '@/lib/finances/derived';
import { EmptyState } from '@/components/ui/empty-state';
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
  const maxDaySpend = Math.max(0, ...days.map((d) => d.spent));
  const chartScaleMax = Math.max(10, Math.ceil(Math.max(maxDaySpend, safeDailyPace) * 1.15));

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
          <div
            role="region"
            aria-label="Daily spending"
            className="flex-1 flex flex-col justify-end pt-2"
          >
            {/* Daily limit threshold line */}
            {safeDailyPace > 0 && (
              <div
                className="relative border-t border-dashed fin-chart-limit-line mb-1"
                role="separator"
                aria-label={`${currencySymbol}${safeDailyPace} daily limit`}
                data-purpose="finances-limit-line"
              />
            )}

            {/* 7 Bars grounded on x-axis baseline */}
            <div
              className="grid grid-cols-7 gap-2 items-end border-b fin-hairline pt-2"
              style={{ height: '116px' }}
            >
              {days.map((day, index) => {
                const spent = Number(day.spent) || 0;
                const heightPx =
                  spent > 0
                    ? Math.max(8, Math.round((spent / chartScaleMax) * 86))
                    : 3;

                return (
                  <div
                    key={`${day.date ?? day.dayLabel}-${index}`}
                    className="flex flex-col items-center justify-end gap-1 h-full"
                  >
                    <span
                      className="font-mono text-[11px] leading-4 text-on-surface-variant tabular-nums"
                      style={LINING_NUMS_STYLE}
                    >
                      {spent > 0 ? `${currencySymbol}${Math.round(spent)}` : '-'}
                    </span>
                    <div
                      className={`w-6 sm:w-7 rounded-t-[8px] transition-all duration-300 ${
                        day.isToday
                          ? 'fin-chart-bar-today'
                          : 'fin-chart-bar-past border border-b-0'
                      }`}
                      style={{ height: `${heightPx}px` }}
                      title={`${day.dayLabel}: ${currencySymbol}${Math.round(spent)}`}
                    />
                  </div>
                );
              })}
            </div>

            {/* X-Axis Day Labels */}
            <div className="grid grid-cols-7 gap-2 pt-1.5 items-center text-center">
              {days.map((day, index) => (
                <span
                  key={`label-${day.date ?? day.dayLabel}-${index}`}
                  className={`font-mono text-[11px] leading-4 ${
                    day.isToday
                      ? 'inline-flex items-center justify-center gap-1 fin-text-primary font-medium'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {day.isToday && (
                    <span className="w-1.5 h-1.5 rounded-full fin-dot-brand shrink-0" aria-hidden="true" />
                  )}
                  <span>{day.isToday ? 'Today' : day.dayLabel}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
