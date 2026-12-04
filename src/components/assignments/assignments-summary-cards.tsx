'use client';

import React from 'react';
import type { AssignmentWithProject } from '@/lib/actions/assignments';
import { dueDateToCalendarDate, formatCalendarDate, APP_TIMEZONE } from '@/lib/utils/date';

interface AssignmentsSummaryCardsProps {
  overdueCount: number;
  dueThisWeekCount: number;
  completedThisWeekCount: number;
  nextAssignment: AssignmentWithProject | null;
  timeZone?: string;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function AssignmentsSummaryCards({
  overdueCount,
  dueThisWeekCount,
  completedThisWeekCount,
  nextAssignment,
  timeZone,
}: AssignmentsSummaryCardsProps) {
  const isAllCaughtUp = overdueCount === 0;
  const tz =
    timeZone ||
    (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : APP_TIMEZONE) ||
    APP_TIMEZONE;

  const weekProgressPct =
    dueThisWeekCount > 0
      ? Math.min(100, Math.round((completedThisWeekCount / dueThisWeekCount) * 100))
      : 0;

  const nextSummaryText = nextAssignment
    ? `${
        nextAssignment.due_date
          ? formatCalendarDate(dueDateToCalendarDate(nextAssignment.due_date, tz), 'short')
          : 'No date'
      } — ${nextAssignment.title}`
    : 'nothing coming up';

  return (
    <section
      aria-label="Assignment summary"
      data-purpose="assignments-summary-strip"
      className="w-full border rounded-xl px-2.5 py-2 md:px-2 md:py-1 min-h-[44px] flex flex-wrap md:flex-nowrap items-center justify-between gap-2 md:gap-3"
    >
      <div className="flex flex-wrap md:flex-nowrap items-center gap-x-1 gap-y-1 min-w-0">
        {/* 1. Overdue */}
        <div className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 shrink-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isAllCaughtUp ? 'assign-dot-brand' : 'bg-error'
            }`}
            aria-hidden="true"
          />
          <span
            className="font-mono text-[11px] leading-4 font-medium text-on-surface tabular-nums"
            style={LINING_NUMS_STYLE}
          >
            {overdueCount}
          </span>
          <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant whitespace-nowrap">
            overdue
          </span>
        </div>

        <span
          className="hidden sm:inline-block w-px h-4 bg-outline-variant/50 shrink-0"
          aria-hidden="true"
        />

        {/* 2. Due this week */}
        <div className="inline-flex items-center gap-2 rounded-full px-2 py-1 shrink-0">
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span
              className="font-mono text-[11px] leading-4 font-medium text-on-surface tabular-nums"
              style={LINING_NUMS_STYLE}
            >
              {dueThisWeekCount}
            </span>
            <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
              due this week
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 shrink-0">
            <span
              className="w-12 h-1.5 assign-track-bg rounded-full overflow-hidden inline-block"
              aria-hidden="true"
            >
              <span
                className="block h-full assign-track-fill rounded-full transition-all duration-300"
                style={{ width: `${weekProgressPct}%` }}
              />
            </span>
            <span
              className="font-mono text-[11px] leading-4 font-medium text-on-surface-variant tabular-nums whitespace-nowrap"
              style={LINING_NUMS_STYLE}
            >
              {`${completedThisWeekCount}/${dueThisWeekCount}`}
            </span>
          </span>
        </div>

        <span
          className="hidden md:inline-block w-px h-4 bg-outline-variant/50 shrink-0"
          aria-hidden="true"
        />

        {/* 3. Next deadline */}
        <div className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 min-w-0 max-w-full">
          <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant shrink-0">
            Next:
          </span>
          <span
            className={`font-sans text-[13px] leading-[18px] truncate max-w-[240px] sm:max-w-[320px] lg:max-w-[420px] ${
              nextAssignment ? 'text-on-surface font-medium' : 'text-outline'
            }`}
          >
            {nextSummaryText}
          </span>
        </div>
      </div>

      {/* Far right: Status Badge Pill */}
      <span
        className={`${
          isAllCaughtUp ? 'assign-badge-teal' : 'assign-badge-red'
        } border rounded-full px-2.5 py-0.5 inline-flex items-center gap-1.5 font-mono text-[11px] leading-4 font-medium shrink-0 whitespace-nowrap`}
        style={LINING_NUMS_STYLE}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isAllCaughtUp ? 'assign-dot-brand' : 'bg-error'
          }`}
          aria-hidden="true"
        />
        <span>{isAllCaughtUp ? 'All caught up' : `${overdueCount} overdue`}</span>
      </span>
    </section>
  );
}
