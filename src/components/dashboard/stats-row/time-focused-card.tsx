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
      className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
      aria-label={`Open Focus History (${remaining.isGoalMet ? 'Daily goal met' : `${remaining.formattedRemaining} left`})`}
    >
      <Card
        padding="none"
        surface="lowest"
        interactive={true}
        className="flex h-full min-h-[102px] flex-col justify-between gap-2 px-[17px] py-[16px] min-w-0 !border-outline-variant"
        data-purpose="time-focused-card"
      >
        <h2 className="font-sans text-title-md font-semibold !text-[13px] !leading-tight tracking-tight text-on-surface">
          Time Focused
        </h2>

        <div className="flex items-baseline gap-1.5 min-w-0">
          <span
            className="font-mono text-[26px] leading-none font-bold tracking-tight text-on-surface truncate"
            style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
          >
            {timeFocused.formattedTime}
          </span>
          <span
            className="font-mono text-[12px] text-outline shrink-0"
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
      </Card>
    </Link>
  );
}
