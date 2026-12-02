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
      className="relative flex flex-col justify-between gap-1.5 p-3 lg:px-4 lg:py-[clamp(8px,1.4dvh,15px)] lg:min-h-[clamp(90px,13.6dvh,126px)] min-w-0 !border-outline-variant"
      data-purpose="daily-streak-card"
    >
      {/* Single Compact Top Row: Title + "0 of 2 today" pill + Milestones on left, Day count + short bar on right */}
      <div className="flex items-start justify-between gap-2">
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
            <Pill
              tone={badgeTone}
              className="border border-outline-variant bg-surface-container px-2 py-0.5 text-[10px] text-on-surface-variant"
            >
              {badgeText}
            </Pill>
          </button>
          {onOpenMilestones && (
            <button
              type="button"
              onClick={onOpenMilestones}
              className="font-mono text-[11px] font-medium text-primary hover:underline transition-colors cursor-pointer rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
            >
              Milestones
            </button>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-end">
          <button
            type="button"
            onClick={() => setIsPopoverOpen((prev) => !prev)}
            className="group flex shrink-0 items-baseline gap-1 text-right cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            <span
              className="font-mono text-[clamp(1.25rem,2.6dvh,1.625rem)] leading-none font-bold tracking-tight text-on-surface transition-colors group-hover:text-primary"
              style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
            >
              {currentStreak}
            </span>
            <span className="font-sans text-body-xs text-outline">
              {currentStreak === 1 ? 'day' : 'days'}
            </span>
          </button>
          <div
            className="mt-1.5 h-1 w-24 overflow-hidden rounded-full bg-surface-container"
            aria-hidden="true"
            data-purpose="streak-short-bar"
          >
            {checklist.completedCount > 0 && (
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      (checklist.completedCount / Math.max(1, checklist.totalRequired)) * 100
                    )
                  )}%`,
                }}
              />
            )}
          </div>
        </div>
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
          let dotStyle = 'h-2 w-2 bg-surface-container';

          if (day.isFrozen) {
            dotStyle = day.isToday
              ? 'h-2.5 w-2.5 bg-primary/45 ring-1 ring-primary'
              : 'h-2 w-2 bg-secondary/45 ring-1 ring-secondary';
          } else if (day.isToday) {
            dotStyle = 'h-2.5 w-2.5 bg-primary';
          } else if (day.isQualified) {
            dotStyle = 'h-2 w-2 bg-secondary';
          }

          return (
            <div key={day.date} className="flex flex-col items-center gap-1.5">
              <span
                className={`font-mono text-[10px] leading-none ${
                  day.isToday
                    ? 'font-semibold text-on-surface'
                    : 'font-medium text-on-surface-variant'
                }`}
              >
                {day.dayLabel}
              </span>
              <span className="flex h-2.5 items-center justify-center">
                <span className={`rounded-full transition-all ${dotStyle}`} />
              </span>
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
