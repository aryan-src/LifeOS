'use client';

import React from 'react';
import { CheckCircle2, Flame, ListChecks, TrendingUp } from 'lucide-react';
import type { HabitSummaryMetrics } from '@/lib/habits/derived';

interface HabitSummaryCardsProps {
  summary: HabitSummaryMetrics;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function HabitSummaryCards({ summary }: HabitSummaryCardsProps) {
  return (
    <section
      aria-label="Habit summary metrics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 items-stretch"
      data-purpose="habits-summary-row"
    >
      {/* 1. Active Habits */}
      <article
        data-purpose="habits-kpi-card"
        className="border rounded-2xl shadow-sm flex flex-col overflow-hidden"
      >
        <div
          data-purpose="habits-forest-header"
          className="px-4 py-2 flex items-center justify-between gap-2"
        >
          <span className="font-mono text-[11px] leading-4 uppercase tracking-wide font-medium">
            ACTIVE HABITS
          </span>
          <ListChecks className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </div>
        <div className="px-4 py-3 flex items-baseline gap-2 flex-1">
          <span
            className="font-mono text-[26px] leading-8 tracking-[-0.5px] font-bold text-on-surface tabular-nums"
            style={LINING_NUMS_STYLE}
          >
            {summary.activeCount}
          </span>
          <span className="font-mono text-[11px] leading-4 text-on-surface-variant">
            {summary.activeCount === 1 ? 'habit' : 'habits'}
          </span>
        </div>
      </article>

      {/* 2. Today */}
      <article
        data-purpose="habits-kpi-card"
        className="border rounded-2xl shadow-sm flex flex-col overflow-hidden"
      >
        <div
          data-purpose="habits-forest-header"
          className="px-4 py-2 flex items-center justify-between gap-2"
        >
          <span className="font-mono text-[11px] leading-4 uppercase tracking-wide font-medium">
            TODAY
          </span>
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </div>
        <div className="px-4 py-3 flex flex-col gap-2 flex-1 justify-center">
          <span
            className="font-mono text-[26px] leading-8 tracking-[-0.5px] font-bold text-on-surface tabular-nums"
            style={LINING_NUMS_STYLE}
          >
            {`${summary.completedTodayCount}/${summary.activeCount}`}
          </span>
          <progress
            value={summary.completedTodayCount}
            max={Math.max(1, summary.activeCount)}
            aria-label="Today's habit completion"
            className="habits-progress-bar w-full h-1.5"
          />
        </div>
      </article>

      {/* 3. Best Streak */}
      <article
        data-purpose="habits-kpi-card"
        className="border rounded-2xl shadow-sm flex flex-col overflow-hidden"
      >
        <div
          data-purpose="habits-forest-header"
          className="px-4 py-2 flex items-center justify-between gap-2"
        >
          <span className="font-mono text-[11px] leading-4 uppercase tracking-wide font-medium">
            BEST STREAK
          </span>
          <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </div>
        <div className="px-4 py-3 flex items-center flex-1">
          <span
            className="font-mono text-[26px] leading-8 tracking-[-0.5px] font-bold text-on-surface tabular-nums"
            style={LINING_NUMS_STYLE}
          >
            {`${summary.bestStreak}D`}
          </span>
        </div>
      </article>

      {/* 4. Weekly Pace */}
      <article
        data-purpose="habits-kpi-card"
        className="border rounded-2xl shadow-sm flex flex-col overflow-hidden"
      >
        <div
          data-purpose="habits-forest-header"
          className="px-4 py-2 flex items-center justify-between gap-2"
        >
          <span className="font-mono text-[11px] leading-4 uppercase tracking-wide font-medium">
            WEEKLY PACE
          </span>
          <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </div>
        <div className="px-4 py-3 flex items-center flex-1">
          <span
            className="font-mono text-[26px] leading-8 tracking-[-0.5px] font-bold text-on-surface tabular-nums"
            style={LINING_NUMS_STYLE}
          >
            {`${summary.weeklyAvgPercent}%`}
          </span>
        </div>
      </article>
    </section>
  );
}
