'use client';

import React from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { ProgressBar } from '@/components/ui/progress-bar';
import { computeBudgetUtilization } from '@/lib/daily-loop/dashboard-derived';

interface PocketLedgerCardProps {
  pocketLedger: {
    spentAmount: number;
    monthlyAllowance: number;
    remainingAllowance: number;
    allowancePercent: number;
    currentMonth: string;
  };
  todayDateStr?: string;
  variant?: 'card' | 'embedded';
}

export function PocketLedgerCard({
  pocketLedger,
  todayDateStr = '',
  variant = 'card',
}: PocketLedgerCardProps) {
  const { spentAmount, remainingAllowance, monthlyAllowance, currentMonth } = pocketLedger;
  const derived = computeBudgetUtilization(
    spentAmount,
    monthlyAllowance,
    todayDateStr || new Date().toISOString().slice(0, 10)
  );

  const isLimitSet = monthlyAllowance > 0;
  const displayRemaining =
    typeof derived.remainingAmount === 'number'
      ? derived.remainingAmount
      : remainingAllowance;

  if (variant === 'embedded') {
    return (
      <div
        className="border-t border-outline-variant/30 pt-2 shrink-0"
        data-purpose="pocket-ledger-card"
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-label-sm uppercase tracking-[0.08em] text-on-surface-variant">
              Pocket money
            </span>
            <Pill tone="neutral" className="py-0 text-[10px]">
              {currentMonth}
            </Pill>
          </div>
          <Link
            href="/finances"
            className="shrink-0 font-mono text-label-sm font-medium text-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 rounded"
          >
            Expenses →
          </Link>
        </div>

        <Link
          href="/settings"
          className="block rounded-xl p-1 -m-1 transition-colors hover:bg-surface-container-low/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          aria-label={isLimitSet ? 'Open Settings to manage Pocket money' : 'Set monthly limit in Settings'}
        >
          {isLimitSet ? (
            <>
              <div className="flex items-baseline gap-1.5 min-w-0 mb-1">
                <span
                  className="font-mono text-body-md sm:text-title-md font-semibold tracking-tight text-on-surface truncate leading-tight"
                  style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
                >
                  ₹{Math.round(displayRemaining).toLocaleString('en-IN')}
                </span>
                <span
                  className="font-sans text-body-xs text-on-surface-variant shrink-0"
                  style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
                >
                  left of ₹{Math.round(monthlyAllowance).toLocaleString('en-IN')}
                </span>
              </div>

              <ProgressBar
                value={derived.percentUtilized}
                tone={derived.tone}
                size="xs"
                label="Monthly allowance utilization"
              />

              <div className="mt-1 flex items-center justify-between font-mono text-[11px] leading-tight text-on-surface-variant">
                <span style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}>
                  ₹{derived.safeDailyPace.toLocaleString('en-IN')}/day safe pace
                </span>
                <span style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}>
                  {derived.daysLeftInMonth}d left
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="min-w-0">
                <span className="block font-sans text-body-sm font-medium text-on-surface">
                  Set your monthly limit
                </span>
                <span className="font-mono text-[11px] text-outline">Pace untracked</span>
              </div>
              <span className="shrink-0 font-mono text-label-sm font-medium text-secondary">
                Set limit →
              </span>
            </div>
          )}
        </Link>
      </div>
    );
  }

  return (
    <Link
      href="/settings"
      className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
      aria-label={isLimitSet ? "Open Expenses" : "Set monthly limit in Settings"}
    >
      <Card
        padding="md"
        surface="lowest"
        interactive={true}
        className="flex h-full flex-col justify-between gap-3 min-w-0"
        data-purpose="pocket-ledger-card"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-label-sm uppercase tracking-[0.08em] text-on-surface-variant">
            Pocket money
          </span>
          <Pill tone="neutral">{currentMonth}</Pill>
        </div>

        {isLimitSet ? (
          <>
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span
                className="font-mono text-numeric-timer font-semibold tracking-tight text-on-surface truncate"
                style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
              >
                ₹{Math.round(displayRemaining).toLocaleString('en-IN')}
              </span>
              <span
                className="font-sans text-body-sm text-on-surface-variant shrink-0"
                style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
              >
                left of ₹{Math.round(monthlyAllowance).toLocaleString('en-IN')}
              </span>
            </div>

            <div className="space-y-2">
              <ProgressBar
                value={derived.percentUtilized}
                tone={derived.tone}
                size="xs"
                label="Monthly allowance utilization"
              />
              <div className="flex items-center justify-between font-mono text-label-sm text-on-surface-variant">
                <span style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}>
                  ₹{derived.safeDailyPace.toLocaleString('en-IN')}/day safe pace
                </span>
                <span style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}>
                  {derived.daysLeftInMonth}d left
                </span>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1 py-1">
              <span className="font-sans text-body-md font-semibold text-on-surface">
                Set your monthly limit
              </span>
              <p className="font-sans text-body-xs text-on-surface-variant line-clamp-2">
                Establish a monthly budget to track spending pace and safe daily allowance.
              </p>
            </div>

            <div className="flex items-center justify-between font-mono text-label-sm pt-2 border-t border-outline-variant/30">
              <span className="text-secondary font-medium">Set limit →</span>
              <span className="text-outline">Pace untracked</span>
            </div>
          </>
        )}
      </Card>
    </Link>
  );
}
