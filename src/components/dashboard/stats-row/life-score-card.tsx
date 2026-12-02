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
      padding="none"
      surface="lowest"
      className="flex h-full flex-col justify-between gap-1 p-3 lg:px-4 lg:py-[clamp(8px,1.4dvh,15px)] min-w-0 overflow-hidden !border-outline-variant"
      data-purpose="life-score-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-1 min-w-0">
        <h2 className="font-sans text-title-md font-semibold !text-[clamp(12px,1.45dvh,14px)] !leading-tight tracking-tight text-on-surface shrink-0 whitespace-nowrap">
          Life Score
        </h2>
        {hasDelta && (
          <Pill
            tone={isPositive ? 'secondary' : 'tertiary'}
            className="!px-1.5 !py-0 !text-[9.5px] !normal-case !tracking-tight shrink-0 max-w-full truncate"
          >
            {deltaText}
          </Pill>
        )}
      </div>

      <div className="flex items-baseline gap-1.5">
        <span
          className="font-mono text-[clamp(1.25rem,2.6dvh,1.75rem)] leading-none font-bold tracking-tight text-on-surface"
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

      <ProgressBar
        value={lifeScore.total}
        tone="secondary"
        size="xs"
        label="Life Score"
      />
    </Card>
  );
}
