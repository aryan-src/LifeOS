'use client';

import React from 'react';
import type { LifeScoreBreakdown } from '@/lib/daily-loop/types';
import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';

interface LifeScoreCardProps {
  lifeScore: LifeScoreBreakdown;
}

export function LifeScoreCard({ lifeScore }: LifeScoreCardProps) {
  return (
    <Card
      padding="none"
      surface="lowest"
      className="flex h-full min-h-[102px] flex-col justify-between gap-2 px-[17px] py-[16px] min-w-0 !border-outline-variant"
      data-purpose="life-score-card"
    >
      <h2 className="font-sans text-title-md font-semibold !text-[13px] !leading-tight tracking-tight text-on-surface">
        Life Score
      </h2>

      <div className="flex items-baseline gap-1.5">
        <span
          className="font-mono text-[26px] leading-none font-bold tracking-tight text-on-surface"
          style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
        >
          {lifeScore.total}
        </span>
        <span
          className="font-mono text-[12px] text-outline"
          style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
        >
          / 100
        </span>
      </div>

      <ProgressBar
        value={lifeScore.total}
        tone="primary"
        size="xs"
        label="Life Score"
      />
    </Card>
  );
}
