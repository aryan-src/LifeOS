'use client';

import React, { useState } from 'react';
import type { StreakState } from '@/lib/daily-loop/types';
import type { WeekStripDay } from '@/lib/actions/daily-loop';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { StreakPopover } from './streak-popover';

interface DailyStreakCardProps {
  streakState: StreakState;
  weekStrip: WeekStripDay[];
  onOpenQuickCapture?: (prefix: string) => void;
  onOpenMilestones?: () => void;
}

export function DailyStreakCard({
  streakState,
  weekStrip,
  onOpenQuickCapture,
  onOpenMilestones,
}: DailyStreakCardProps) {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  const { currentStreak, isTodayQualified, checklist } = streakState;

  const badgeText = isTodayQualified
    ? 'Consistent'
    : `${checklist.completedCount} of ${checklist.totalRequired} today`;
  const badgeTone = isTodayQualified
    ? 'secondary'
    : checklist.completedCount === 1
    ? 'tertiary'
    : 'neutral';

  return (
    <Card
      padding="none"
      surface="lowest"
      className="relative flex flex-col justify-between gap-1 p-3 lg:py-2 lg:px-3.5 min-w-0"
      data-purpose="daily-streak-card"
    >
      {/* Single Compact Top Row: Title + "0 of 2 today" pill + Milestones on left, Day count on right */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <h2 className="font-sans text-title-md font-semibold tracking-tight text-on-surface shrink-0">
            Daily Streak
          </h2>
          <button
            type="button"
            onClick={() => setIsPopoverOpen((prev) => !prev)}
            aria-expanded={isPopoverOpen}
            aria-label="Toggle daily streak details"
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            <Pill tone={badgeTone} className="px-2 py-0 text-[10px]">
              {badgeText}
            </Pill>
          </button>
          {onOpenMilestones && (
            <button
              type="button"
              onClick={onOpenMilestones}
              className="font-mono text-[11px] text-on-surface-variant hover:text-secondary transition-colors cursor-pointer rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
            >
              Milestones
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsPopoverOpen((prev) => !prev)}
          className="group flex shrink-0 items-baseline gap-1 border-b border-outline-variant/30 pb-0.5 text-right cursor-pointer rounded-t-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
        >
          <span
            className="font-mono text-[clamp(1.125rem,1.8dvh+0.3rem,1.625rem)] leading-none font-semibold tracking-tight text-on-surface transition-colors group-hover:text-secondary"
            style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
          >
            {currentStreak}
          </span>
          <span className="font-sans text-body-xs text-on-surface-variant">
            {currentStreak === 1 ? 'day' : 'days'}
          </span>
        </button>
      </div>

      {/* 7-Day M–S Dot Strip */}
      <button
        type="button"
        onClick={() => setIsPopoverOpen((prev) => !prev)}
        title="Click to view streak breakdown"
        aria-label="Weekly streak progress strip"
        className="grid grid-cols-7 gap-1 cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
      >
        {weekStrip.map((day) => {
          let dotStyle = 'bg-surface-container-highest';

          if (day.isQualified) {
            dotStyle = 'bg-secondary';
          } else if (day.isFrozen) {
            dotStyle = 'bg-secondary/45 ring-1 ring-secondary';
          } else if (day.isToday) {
            dotStyle = 'bg-on-tertiary-container ring-2 ring-tertiary-fixed/60';
          }

          return (
            <div key={day.date} className="flex flex-col items-center gap-1">
              <span
                className={`font-mono text-[10px] leading-none ${
                  day.isToday
                    ? 'font-semibold text-on-surface'
                    : 'text-outline'
                }`}
              >
                {day.dayLabel}
              </span>
              <span className={`h-2 w-2 rounded-full transition-all ${dotStyle}`} />
            </div>
          );
        })}
      </button>

      <StreakPopover
        streakState={streakState}
        weekStrip={weekStrip}
        isOpen={isPopoverOpen}
        onClose={() => setIsPopoverOpen(false)}
        onOpenQuickCapture={onOpenQuickCapture}
        onOpenMilestones={onOpenMilestones}
      />
    </Card>
  );
}
