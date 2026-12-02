'use client';

import React from 'react';
import type { LifeScoreBreakdown } from '@/lib/daily-loop/types';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { ProgressBar } from '@/components/ui/progress-bar';

interface LifeScoreCardProps {
  lifeScore: LifeScoreBreakdown;
}

export function LifeScoreCard({ lifeScore }: LifeScoreCardProps) {
  const delta = lifeScore.deltaVsYesterday;
  const isPositive = delta > 0;
  const hasDelta = typeof delta === 'number' && delta !== 0;

  const deltaText = `${isPositive ? '+' : ''}${delta} vs yesterday`;
  return (
    <Card
      padding="sm"
      surface="lowest"
      className="flex h-full flex-col justify-between gap-3 min-w-0"
      data-purpose="life-score-card"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-sans text-title-md font-semibold tracking-tight text-on-surface">
          Life Score
        </h2>
        {hasDelta && (
          <Pill tone={isPositive ? 'secondary' : 'tertiary'}>
            {deltaText}
          </Pill>
        )}
      </div>

      <div className="flex items-baseline gap-1.5">
        <span
          className="font-mono text-numeric-timer font-semibold tracking-tight text-on-surface"
          style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
        >
          {lifeScore.total}
        </span>
        <span
          className="font-mono text-label-md text-outline"
          style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
        >
          / 100
        </span>
      </div>

      <div className="pt-0.5">
        <ProgressBar
          value={lifeScore.total}
          tone="secondary"
          size="xs"
          label="Life Score"
        />
      </div>
    </Card>
  );
}
