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
        className="flex h-full flex-col justify-between gap-1 p-3 lg:px-4 lg:py-[clamp(8px,1.4dvh,15px)] min-w-0 overflow-hidden !border-outline-variant"
        data-purpose="time-focused-card"
      >
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-sans text-title-md font-semibold !text-[clamp(12px,1.45dvh,14px)] !leading-tight tracking-tight text-on-surface">
            Time Focused
          </h2>
        </div>

        <div className="flex items-baseline gap-1.5 min-w-0">
          <span
            className="font-mono text-[clamp(1.25rem,2.6dvh,1.75rem)] leading-none font-bold tracking-tight text-on-surface truncate"
            style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
          >
            {timeFocused.formattedTime}
          </span>
          <span
            className="font-mono text-label-md text-outline shrink-0"
            style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
          >
            / {compactGoal}
          </span>
        </div>

        <ProgressBar
          value={timeFocused.percent}
          tone="secondary"
          size="xs"
          label="Daily focus goal progress"
        />
      </Card>
    </Link>
  );
}
