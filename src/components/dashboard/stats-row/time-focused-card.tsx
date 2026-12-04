'use client';

import React from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { computeFocusRemaining, formatMinutesCompact } from '@/lib/daily-loop/dashboard-derived';

interface TimeFocusedCardProps {
  timeFocused: {
    minutes: number;
    goalMinutes: number;
    formattedTime: string;
    formattedGoal: string;
    percent: number;
  };
}

export function TimeFocusedCard({ timeFocused }: TimeFocusedCardProps) {
  const remaining = computeFocusRemaining(timeFocused.minutes, timeFocused.goalMinutes);
  const compactGoal = formatMinutesCompact(timeFocused.goalMinutes);

  return (
    <Link
      href="/focus"
      className="block h-full rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
      aria-label={`Open Focus History (${remaining.isGoalMet ? 'Daily goal met' : `${remaining.formattedRemaining} left`})`}
    >
      <Card
        padding="none"
        surface="lowest"
        interactive={true}
        className="flex h-full min-h-[102px] flex-col overflow-hidden min-w-0 !border-outline-variant"
        data-purpose="time-focused-card"
      >
        <div
          data-purpose="dashboard-forest-header"
          className="px-4 py-2 flex items-center justify-between gap-2 shrink-0"
        >
          <h2
            data-purpose="dashboard-forest-header-title"
            className="font-mono text-[11px] leading-4 uppercase tracking-wide font-medium"
          >
            Time Focused
          </h2>
        </div>

        <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-2">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span
              className="font-mono text-[26px] leading-[32px] font-bold tracking-[-0.5px] text-on-surface truncate tabular-nums"
              style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
            >
              {timeFocused.formattedTime}
            </span>
            <span
              className="font-mono text-[11px] leading-4 dash-text-muted shrink-0 tabular-nums"
              style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
            >
              / {compactGoal}
            </span>
          </div>

          <ProgressBar
            value={timeFocused.percent}
            tone="primary"
            size="xs"
            label="Daily focus goal progress"
          />
        </div>
      </Card>
    </Link>
  );
}
