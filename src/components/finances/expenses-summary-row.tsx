'use client';

import React from 'react';
import Link from 'next/link';
import type { ExpensesDerivedSummary } from '@/lib/finances/derived';
import { formatCurrency } from '@/lib/utils/format';

interface ExpensesSummaryRowProps {
  summary: ExpensesDerivedSummary;
  currencySymbol: string;
  overviewTitle?: string;
}

const TABULAR_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'tabular-nums',
};

export function ExpensesSummaryRow({
  summary,
  currencySymbol,
  overviewTitle = 'Monthly Summary',
}: ExpensesSummaryRowProps) {
  const hasLimit = summary.monthlyLimit > 0;

  const statusToneClass =
    summary.barTone === 'error'
      ? 'fin-status-red'
      : summary.barTone === 'tertiary'
      ? 'fin-status-peach'
      : 'fin-status-teal';

  const dotToneClass =
    summary.barTone === 'error'
      ? 'fin-dot-red'
      : summary.barTone === 'tertiary'
      ? 'fin-dot-morning'
      : 'fin-dot-brand';

  const fillToneClass =
    summary.barTone === 'error'
      ? 'bg-error'
      : summary.barTone === 'tertiary'
      ? 'bg-on-tertiary-container'
      : 'fin-fill-primary';

  const paceBadgeLabel =
    summary.barTone === 'error'
      ? 'Over limit'
      : summary.barTone === 'tertiary'
      ? 'Watch pace'
      : 'Good';

  return (
    <article
      className="h-full border rounded-2xl shadow-sm flex flex-col overflow-hidden"
      data-purpose="expenses-summary-section"
    >
      {/* Forest Green Card Header */}
      <div
        data-purpose="expenses-forest-header"
        className="px-4 py-2 flex items-center justify-between gap-2 shrink-0"
      >
        <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
          {overviewTitle}
        </h2>
      </div>

      {hasLimit ? (
        <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-2.5">
          {/* 1. SPENT */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] leading-4 text-on-surface-variant uppercase tracking-wide font-medium">
                SPENT
              </span>
              <span
                data-purpose="expenses-summary-status"
                className={`${statusToneClass} inline-flex items-center gap-1 font-mono text-[11px] leading-4 font-medium tabular-nums`}
                style={TABULAR_NUMS_STYLE}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${dotToneClass}`} aria-hidden="true" />
                <span>{`${summary.percentUtilized}% used`}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-1">
              <span
                className="font-mono text-[18px] leading-6 tracking-[-0.3px] font-bold text-on-surface tabular-nums"
                style={TABULAR_NUMS_STYLE}
              >
                {`${currencySymbol}${formatCurrency(summary.totalSpent)}`}
              </span>
              <span
                className="font-mono text-[11px] leading-4 text-on-surface-variant tabular-nums"
                style={TABULAR_NUMS_STYLE}
              >
                {`/ ${currencySymbol}${formatCurrency(summary.monthlyLimit)}`}
              </span>
            </div>

            <div className="flex flex-col gap-1 pt-0.5">
              <div className="relative w-full h-4">
                <span
                  className="absolute bottom-0 -translate-x-1/2 font-mono text-[11px] leading-4 fin-text-peach uppercase font-medium tabular-nums"
                  style={{ ...TABULAR_NUMS_STYLE, left: '75%' }}
                >
                  75%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Monthly budget utilized"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(summary.percentUtilized)}
                className="relative w-full h-1.5 fin-track-bg rounded-full overflow-visible"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${fillToneClass}`}
                  style={{ width: `${Math.min(100, summary.percentUtilized)}%` }}
                />
                <span
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-0.5 h-2.5 fin-dot-morning"
                  style={{ left: '75%' }}
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <hr className="border-t fin-hairline" />

          {/* 2. LEFT */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] leading-4 text-on-surface-variant uppercase tracking-wide font-medium">
                LEFT
              </span>
              <span
                data-purpose="expenses-summary-status"
                className={`${
                  summary.remainingBalance > 0 ? 'fin-status-teal' : 'fin-status-red'
                } inline-flex items-center gap-1 font-mono text-[11px] leading-4 font-medium tabular-nums`}
                style={TABULAR_NUMS_STYLE}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    summary.remainingBalance > 0 ? 'fin-dot-brand' : 'fin-dot-red'
                  }`}
                  aria-hidden="true"
                />
                <span>{`${summary.daysLeft} ${summary.daysLeft === 1 ? 'day' : 'days'} left`}</span>
              </span>
            </div>
            <span
              className={`font-mono text-[18px] leading-6 tracking-[-0.3px] font-bold tabular-nums ${
                summary.remainingBalance > 0 ? 'fin-text-primary' : 'text-error'
              }`}
              style={TABULAR_NUMS_STYLE}
            >
              {`${currencySymbol}${formatCurrency(summary.remainingBalance)}`}
            </span>
          </div>

          <hr className="border-t fin-hairline" />

          {/* 3. DAILY LIMIT */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] leading-4 text-on-surface-variant uppercase tracking-wide font-medium">
                DAILY LIMIT
              </span>
              <span
                data-purpose="expenses-summary-status"
                className={`${statusToneClass} inline-flex items-center gap-1 font-mono text-[11px] leading-4 font-medium`}
                style={TABULAR_NUMS_STYLE}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${dotToneClass}`} aria-hidden="true" />
                <span>{paceBadgeLabel}</span>
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <span
                className="font-mono text-[18px] leading-6 tracking-[-0.3px] font-bold text-on-surface tabular-nums"
                style={TABULAR_NUMS_STYLE}
              >
                {`${currencySymbol}${summary.safeDailyPace.toLocaleString('en-IN')}`}
              </span>
              <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
                / day
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-3">
          <div className="flex flex-col gap-1 py-1">
            <span className="font-mono text-[11px] leading-4 text-on-surface-variant uppercase tracking-wide font-medium">
              SPENT
            </span>
            <div
              className="font-mono text-[18px] leading-6 font-bold text-on-surface tabular-nums"
              style={TABULAR_NUMS_STYLE}
            >
              {`${currencySymbol}${formatCurrency(summary.totalSpent)}`}
            </div>
          </div>

          <hr className="border-t fin-hairline" />

          <div className="flex flex-1 flex-col justify-between gap-3 pt-1">
            <div className="space-y-1">
              <h3 className="font-sans text-[14px] leading-5 font-semibold text-on-surface">
                No monthly limit set
              </h3>
              <p className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
                Establish a monthly allowance or spending cap to activate daily limit pace telemetry.
              </p>
            </div>
            <Link
              href="/settings"
              data-purpose="finances-primary-btn"
              className="inline-flex items-center justify-center rounded-full px-4 py-2 font-sans text-[12px] leading-4 font-medium hover:opacity-95 transition-opacity"
            >
              Set your monthly limit
            </Link>
          </div>
        </div>
      )}
    </article>
  );
}
