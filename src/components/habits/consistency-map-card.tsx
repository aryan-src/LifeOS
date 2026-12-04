'use client';

import React, { useMemo } from 'react';
import type { HabitWithLog } from '@/lib/actions/habits';

interface ConsistencyMapCardProps {
  habits: HabitWithLog[];
  todayStr: string;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

/**
 * 35-day (5 weeks x 7 days) calendar consistency heatmap with Stitch forest-green header bar.
 */
export function ConsistencyMapCard({ habits, todayStr }: ConsistencyMapCardProps) {
  const days = useMemo(() => {
    const result: Array<{
      dateStr: string;
      label: string;
      completedCount: number;
      totalCount: number;
      ratio: number;
      isToday: boolean;
      isFuture: boolean;
    }> = [];

    const today = new Date(todayStr + 'T00:00:00Z');
    const dayOfWeek = (today.getUTCDay() + 6) % 7; // 0=Mon, 6=Sun
    const startDate = new Date(today);
    startDate.setUTCDate(today.getUTCDate() - dayOfWeek - 28);

    for (let i = 0; i < 35; i++) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const isToday = iso === todayStr;
      const isFuture = iso > todayStr;

      let completedCount = 0;
      const totalCount = habits.length;

      if (!isFuture && totalCount > 0) {
        for (const h of habits) {
          if (isToday ? h.is_completed_today : !!h.weekly_history?.[iso]) {
            completedCount++;
          }
        }
      }

      const ratio = totalCount > 0 ? completedCount / totalCount : 0;
      const monthShort = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
      const dayNum = d.getUTCDate();

      result.push({
        dateStr: iso,
        label: `${monthShort} ${dayNum}`,
        completedCount,
        totalCount,
        ratio,
        isToday,
        isFuture,
      });
    }

    return result;
  }, [habits, todayStr]);

  return (
    <article
      className="w-full border rounded-2xl shadow-sm flex flex-col overflow-hidden"
      data-purpose="consistency-map-card"
    >
      <div
        data-purpose="habits-forest-header"
        className="px-4 py-3 flex items-center justify-between gap-2 shrink-0"
      >
        <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
          Activity
        </h2>
        <span
          data-purpose="habits-header-badge"
          className="border rounded-[8px] px-2 py-0.5 font-mono text-[11px] leading-4 font-medium tabular-nums"
          style={LINING_NUMS_STYLE}
        >
          35 days
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="flex flex-col gap-2">
          {/* Weekday Headers */}
          <div
            className="grid grid-cols-7 gap-1 text-center font-mono text-[11px] leading-4 text-on-surface-variant"
            aria-hidden="true"
          >
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, idx) => (
              <span key={`${day}-${idx}`}>{day}</span>
            ))}
          </div>

          {/* 5x7 Activity Grid */}
          <div
            className="grid grid-cols-7 gap-1"
            role="grid"
            aria-label="35-day habit completion heatmap"
          >
            {days.map((d) => {
              let toneClass = 'habits-cell-empty';
              if (d.isFuture) {
                toneClass = 'habits-cell-future';
              } else if (d.totalCount === 0 || d.completedCount === 0) {
                toneClass = 'habits-cell-empty';
              } else if (d.ratio <= 0.4) {
                toneClass = 'habits-cell-low';
              } else if (d.ratio <= 0.8) {
                toneClass = 'habits-cell-mid';
              } else {
                toneClass = 'habits-cell-high';
              }

              const todayClass = d.isToday ? 'habits-cell-today' : '';

              return (
                <div
                  key={d.dateStr}
                  role="gridcell"
                  tabIndex={0}
                  className={`aspect-square rounded-[8px] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-default ${toneClass} ${todayClass}`}
                  title={`${d.label}: ${d.completedCount}/${d.totalCount} completed`}
                  aria-label={`${d.label}: ${d.completedCount} of ${d.totalCount} habits completed`}
                />
              );
            })}
          </div>
        </div>

        {/* Heatmap Legend */}
        <div className="flex items-center justify-between pt-1">
          <span className="font-mono text-[11px] leading-4 text-on-surface-variant">
            Less
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-[4px] habits-cell-empty" />
            <span className="w-2.5 h-2.5 rounded-[4px] habits-cell-low" />
            <span className="w-2.5 h-2.5 rounded-[4px] habits-cell-mid" />
            <span className="w-2.5 h-2.5 rounded-[4px] habits-cell-high" />
          </div>
          <span className="font-mono text-[11px] leading-4 text-on-surface-variant">
            More
          </span>
        </div>
      </div>
    </article>
  );
}
