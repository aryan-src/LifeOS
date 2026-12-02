'use client';

import React, { useState } from 'react';
import type { StreakState } from '@/lib/daily-loop/types';
import type { WeekStripDay } from '@/lib/actions/daily-loop';
import { Card } from '@/components/ui/card';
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

  const { currentStreak, checklist } = streakState;

  return (
    <Card
      padding="none"
      surface="lowest"
      className="relative flex min-h-[125px] flex-col justify-between gap-3 px-[17px] py-[16px] min-w-0 !border-outline-variant"
      data-purpose="daily-streak-card"
    >
      {/* Top Row: Title on left, Day count + short 4px bar on right */}
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-sans text-title-md font-semibold tracking-tight text-on-surface shrink-0">
          Daily Streak
        </h2>

        <div className="flex shrink-0 flex-col items-end">
          <button
            type="button"
            onClick={() => setIsPopoverOpen((prev) => !prev)}
            className="group flex shrink-0 items-baseline gap-1 text-right cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            <span
              className="font-mono text-[24px] leading-none font-bold tracking-tight text-on-surface transition-colors group-hover:text-primary"
              style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
            >
              {currentStreak}
            </span>
            <span className="font-sans text-[12px] text-outline">
              {currentStreak === 1 ? 'day' : 'days'}
            </span>
          </button>
          <div
            className="mt-2 h-1 w-24 overflow-hidden rounded-full bg-surface-container"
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
