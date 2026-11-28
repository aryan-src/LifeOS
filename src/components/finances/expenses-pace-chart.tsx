'use client';

import React from 'react';
import type { WeeklySpendDay } from '@/lib/finances/derived';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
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
  const hasAnySpend = maxDaySpend > 0;
  const chartScaleMax = Math.max(10, Math.ceil(Math.max(maxDaySpend, safeDailyPace) * 1.25));
  const paceLinePercent = Math.min(92, Math.max(8, (safeDailyPace / chartScaleMax) * 100));

  const hasWeekDelta =
    typeof previousWeekTotal === 'number' && previousWeekTotal > 0;
  const weekDeltaPct = hasWeekDelta
    ? Math.abs(((sevenDayTotal - previousWeekTotal!) / previousWeekTotal!) * 100).toFixed(1)
    : null;
  const isLowerThanLastWeek = hasWeekDelta && sevenDayTotal <= previousWeekTotal!;

  return (
    <Card
      padding="md"
      surface="lowest"
      className="flex h-full flex-col justify-between gap-4"
      data-purpose="expenses-pace-chart"
    >
      {/* Header matching Figma 7-day chart card + pace status pill */}
      <div className="flex items-start justify-between gap-3 border-b border-outline-variant/30 pb-3">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-serif text-headline-sm font-semibold tracking-tight text-on-surface">
            7 day spending chart
          </h2>
          <div className="flex items-center gap-2">
            <Pill tone={safeDailyPace > 0 ? 'secondary' : 'neutral'} dot={safeDailyPace > 0}>
              {safeDailyPace > 0 ? paceStatusText : 'Pace untracked'}
            </Pill>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <span className="block font-mono text-[11px] font-medium text-on-surface-variant">
            Daily Avg
          </span>
          <span
            className="font-mono text-body-md font-semibold text-on-surface"
            style={LINING_NUMS_STYLE}
          >
            {currencySymbol}
            {Math.round(dailyAvg).toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {days.length === 0 ? (
        <EmptyState
          compact={true}
          icon={<BarChart3 className="h-5 w-5" />}
          title="No 7-day spending history yet"
          description="Log expenses to compare daily pace against your monthly budget."
        />
      ) : (
        <div
          role="region"
          aria-label="Daily spending"
          className="relative flex h-56 w-full flex-col justify-end pt-6"
        >
          {/* Dashed Safe Daily Pace Guideline */}
          {safeDailyPace > 0 && (
            <div
              className="pointer-events-none absolute left-0 right-0 z-10 flex items-center"
              style={{ bottom: `calc(${paceLinePercent}% * 0.78 + 26px)` }}
            >
              <div className="w-full border-b border-dashed border-on-tertiary-container/70" />
              <span
                className="absolute -top-5 right-0 rounded border border-dashed border-outline-variant/60 bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-on-tertiary-container"
                style={LINING_NUMS_STYLE}
              >
                {currencySymbol}
                {safeDailyPace} safe pace
              </span>
            </div>
          )}

          {/* 7 Bars */}
          <div className="z-20 grid h-full grid-cols-7 items-end gap-2 sm:gap-3 px-1">
            {days.map((day, index) => {
              const barHeightPct =
                hasAnySpend && day.spent > 0
                  ? Math.max(6, Math.round((day.spent / chartScaleMax) * 100))
                  : 2;
              const isOverPace = safeDailyPace > 0 && day.spent > safeDailyPace;

              const barColorClass = day.isToday
                ? isOverPace
                  ? 'bg-error'
                  : 'bg-secondary'
                : isOverPace
                ? 'bg-on-tertiary-container/80'
                : day.spent > 0
                ? 'bg-surface-container-highest hover:bg-outline/50'
                : 'bg-surface-container';

              return (
                <div
                  key={`${day.date ?? day.dayLabel}-${index}`}
                  className="group flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span
                    className={`font-mono text-[10px] transition-opacity ${
                      day.isToday
                        ? 'rounded border border-dashed border-outline-variant/60 bg-surface px-1.5 py-0.5 font-semibold text-secondary'
                        : 'text-on-surface-variant opacity-75 group-hover:opacity-100'
                    }`}
                    style={LINING_NUMS_STYLE}
                  >
                    {day.spent > 0 ? `${currencySymbol}${Math.round(day.spent)}` : '—'}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      className={`w-full max-w-[38px] rounded-t-md transition-all duration-300 ${barColorClass}`}
                      style={{ height: `${barHeightPct}%` }}
                      title={`${day.dayLabel}: ${currencySymbol}${Math.round(day.spent)}`}
                    />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                      day.isToday
                        ? 'font-semibold text-secondary'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {day.isToday && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-secondary"
                        aria-hidden="true"
                      />
                    )}
                    {day.isToday ? 'Today' : day.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Card Footer matching Figma This Week & trend */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/30 pt-3 font-mono text-label-sm text-on-surface-variant"
        style={LINING_NUMS_STYLE}
      >
        <span>
          This Week:{' '}
          <span className="font-semibold text-on-surface">
            {`${currencySymbol}${Math.round(sevenDayTotal).toLocaleString('en-IN')}`}
          </span>
        </span>

        {hasWeekDelta && weekDeltaPct !== null ? (
          <span
            className={`font-medium ${
              isLowerThanLastWeek ? 'text-secondary' : 'text-on-tertiary-container'
            }`}
          >
            {isLowerThanLastWeek ? '↓' : '↑'} {weekDeltaPct}% vs last week
          </span>
        ) : (
          <span className="text-on-surface-variant">
            {maxDaySpend > 0
              ? `Peak: ${currencySymbol}${Math.round(maxDaySpend).toLocaleString('en-IN')}`
              : 'No spend in last 7d'}
          </span>
        )}
      </div>
    </Card>
  );
}