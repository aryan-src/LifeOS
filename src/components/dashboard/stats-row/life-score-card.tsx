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
      className="flex h-full min-h-[102px] flex-col overflow-hidden min-w-0 !border-outline-variant"
      data-purpose="life-score-card"
    >
      <div
        data-purpose="dashboard-forest-header"
        className="px-4 py-2 flex items-center justify-between gap-2 shrink-0"
      >
        <h2
          data-purpose="dashboard-forest-header-title"
          className="font-mono text-[11px] leading-4 uppercase tracking-wide font-medium"
        >
          Life Score
        </h2>
      </div>

      <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-2">
        <div className="flex items-baseline gap-1.5">
          <span
            className="font-mono text-[26px] leading-[32px] font-bold tracking-[-0.5px] text-on-surface tabular-nums"
            style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
          >
            {lifeScore.total}
          </span>
          <span
            className="font-mono text-[11px] leading-4 dash-text-muted tabular-nums"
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
      </div>
    </Card>
  );
}
