'use client';

import React, { useState } from 'react';
import type { StreakState } from '@/lib/daily-loop/types';
import type { WeekStripDay } from '@/lib/actions/daily-loop';
import { Card } from '@/components/ui/card';
import { StreakPopover } from './streak-popover';

interface DailyStreakCardProps {
  streakState: StreakState;
  weekStrip: WeekStripDay[];
  onOpenSmartInput?: (prefix: string) => void;
  onOpenMilestones?: () => void;
}

export function DailyStreakCard({
  streakState,
  weekStrip,
  onOpenSmartInput,
  onOpenMilestones,
}: DailyStreakCardProps) {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  const { currentStreak } = streakState;

  return (
    <Card
      padding="none"
      surface="lowest"
      className="relative flex flex-col min-w-0 !border-outline-variant"
      data-purpose="daily-streak-card"
    >
      {/* Forest Green Header Bar */}
      <div
        data-purpose="dashboard-forest-header"
        className="rounded-t-[15px] px-4 py-2 flex items-center justify-between gap-2 shrink-0"
      >
        <h2
          data-purpose="dashboard-forest-header-title"
          className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold"
        >
          Daily Streak
        </h2>

        <button
          type="button"
          onClick={() => setIsPopoverOpen((prev) => !prev)}
          data-purpose="dashboard-forest-header-meta"
          aria-expanded={isPopoverOpen}
          className="font-mono text-[11px] leading-4 tabular-nums cursor-pointer rounded px-1 -mr-1 hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
        >
          {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
        </button>
      </div>

      {/* 7-Day M–S Dot Strip */}
      <div className="px-4 py-3 flex-1 flex flex-col justify-center">
        <button
          type="button"
          onClick={() => setIsPopoverOpen((prev) => !prev)}
          title="Click to view streak breakdown"
          aria-label="Weekly streak progress strip"
          className="grid grid-cols-7 gap-2 w-full text-center cursor-pointer rounded-md py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
        >
          {weekStrip.map((day) => {
            let dotStyle = 'h-2 w-2 dash-track-bg';

            if (day.isFrozen) {
              dotStyle = day.isToday
                ? 'h-2.5 w-2.5 dash-dot-primary opacity-75 ring-1 ring-current'
                : 'h-2 w-2 dash-dot-brand opacity-75 ring-1 ring-current';
            } else if (day.isToday) {
              dotStyle = 'h-2.5 w-2.5 dash-dot-primary';
            } else if (day.isQualified) {
              dotStyle = 'h-2 w-2 dash-dot-brand';
            }

            return (
              <div key={day.date} className="flex flex-col items-center gap-1.5">
                <span
                  className={`font-mono text-[11px] leading-4 ${
                    day.isToday
                      ? 'font-semibold text-on-surface'
                      : 'font-medium dash-text-muted'
                  }`}
                >
                  {day.dayLabel}
                </span>
                <span className="flex h-2.5 items-center justify-center">
                  <span className={`rounded-full transition-all ${dotStyle}`} aria-hidden="true" />
                </span>
              </div>
            );
          })}
        </button>
      </div>

      <StreakPopover
        streakState={streakState}
        weekStrip={weekStrip}
        isOpen={isPopoverOpen}
        onClose={() => setIsPopoverOpen(false)}
        onOpenSmartInput={onOpenSmartInput}
        onOpenMilestones={onOpenMilestones}
      />
    </Card>
  );
}
