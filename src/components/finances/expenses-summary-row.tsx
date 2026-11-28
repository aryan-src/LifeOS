'use client';

import React from 'react';
import Link from 'next/link';
import type { ExpensesDerivedSummary } from '@/lib/finances/derived';
import { formatCurrency } from '@/lib/utils/format';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';

interface ExpensesSummaryRowProps {
  summary: ExpensesDerivedSummary;
  currencySymbol: string;
  overviewTitle?: string;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function ExpensesSummaryRow({
  summary,
  currencySymbol,
  overviewTitle = 'Monthly Overview',
}: ExpensesSummaryRowProps) {
  const fillClass =
    summary.barTone === 'error'
      ? 'bg-error'
      : summary.barTone === 'tertiary'
      ? 'bg-on-tertiary-container'
      : 'bg-secondary';

  const paceBadgeLabel =
    summary.barTone === 'error'
      ? 'Over limit'
      : summary.barTone === 'tertiary'
      ? 'Watch pace'
      : 'On Track';

  const hasLimit = summary.monthlyLimit > 0;

  return (
    <Card
      padding="md"
      surface="lowest"
      className="flex h-full flex-col justify-between"
      data-purpose="expenses-summary-section"
    >
      {/* Card Header */}
      <div className="border-b border-outline-variant/30 pb-3">
        <h2 className="font-serif text-headline-sm font-semibold tracking-tight text-on-surface">
          {overviewTitle}
        </h2>
      </div>

      {hasLimit ? (
        <div className="flex flex-1 flex-col justify-between divide-y divide-outline-variant/30">
          {/* 1. SPENT */}
          <div className="flex flex-col gap-2 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-label-sm uppercase tracking-[0.08em] text-on-surface-variant">
                Spent
              </span>
              <Pill tone={summary.barTone} dot={true}>
                {`${summary.percentUtilized}% used`}
              </Pill>
            </div>

            <div className="flex flex-wrap items-baseline gap-1.5">
              <span
                className="font-serif text-[28px] leading-[34px] font-semibold tracking-tight text-on-surface"
                style={LINING_NUMS_STYLE}
              >
                {`${currencySymbol}${formatCurrency(summary.totalSpent)}`}
              </span>
              <span
                className="font-mono text-[11px] text-on-surface-variant"
                style={LINING_NUMS_STYLE}
              >
                {`/ ${currencySymbol}${formatCurrency(summary.monthlyLimit)}`}
              </span>
            </div>

            {/* Progress bar with 75% Advisory Notch */}
            <div className="relative pt-4">
              <div
                role="progressbar"
                aria-label="Monthly budget utilized"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(summary.percentUtilized)}
                className="relative h-1.5 w-full rounded-full bg-surface-container"
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${fillClass}`}
                  style={{ width: `${Math.min(100, summary.percentUtilized)}%` }}
                />
                <div
                  className="absolute -bottom-1 -top-1 z-10 w-0.5 bg-on-tertiary-container"
                  style={{ left: '75%' }}
                  title="75% advisory threshold"
                >
                  <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[9px] font-semibold uppercase tracking-wider text-on-tertiary-container">
                    75% Limit
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. BALANCE */}
          <div className="flex flex-col gap-2 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-label-sm uppercase tracking-[0.08em] text-on-surface-variant">
                Balance
              </span>
              <Pill tone={summary.remainingBalance > 0 ? 'secondary' : 'error'} dot={true}>
                {`${summary.daysLeft} ${summary.daysLeft === 1 ? 'day' : 'days'}`}
              </Pill>
            </div>

            <div
              className={`font-serif text-[28px] leading-[34px] font-semibold tracking-tight ${
                summary.remainingBalance > 0 ? 'text-secondary' : 'text-error'
              }`}
              style={LINING_NUMS_STYLE}
            >
              {`${currencySymbol}${formatCurrency(summary.remainingBalance)}`}
            </div>
          </div>

          {/* 3. SAFE PACE */}
          <div className="flex flex-col gap-1.5 pt-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-label-sm uppercase tracking-[0.08em] text-on-surface-variant">
                Safe pace
              </span>
              <Pill tone={summary.barTone} dot={true}>
                {paceBadgeLabel}
              </Pill>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span
                className="font-serif text-2xl font-semibold tracking-tight text-on-surface"
                style={LINING_NUMS_STYLE}
              >
                {`${currencySymbol}${summary.safeDailyPace.toLocaleString('en-IN')}`}
              </span>
              <span className="font-mono text-label-sm text-on-surface-variant">
                / day
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between divide-y divide-outline-variant/30">
          {/* Spent even without a configured limit */}
          <div className="flex flex-col gap-1.5 py-4">
            <span className="font-mono text-label-sm uppercase tracking-[0.08em] text-on-surface-variant">
              Spent
            </span>
            <div
              className="font-serif text-[28px] leading-[34px] font-semibold tracking-tight text-on-surface"
              style={LINING_NUMS_STYLE}
            >
              {`${currencySymbol}${formatCurrency(summary.totalSpent)}`}
            </div>
          </div>

          {/* Zero-limit calm prompt */}
          <div className="flex flex-1 flex-col justify-between gap-4 pt-4">
            <div className="space-y-1.5">
              <h3 className="font-sans text-body-md font-semibold text-on-surface">
                No monthly limit set
              </h3>
              <p className="font-sans text-body-sm text-on-surface-variant">
                Establish a monthly allowance or spending cap to activate safe daily pace telemetry.
              </p>
            </div>
            <Link
              href="/settings"
              className="inline-flex items-center justify-center rounded-xl bg-secondary px-4 py-2 font-sans text-body-sm font-medium text-on-secondary transition-opacity hover:opacity-95"
            >
              Set your monthly limit
            </Link>
          </div>
        </div>
      )}
    </Card>
  );
}