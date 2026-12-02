'use client';

import React from 'react';
import Link from 'next/link';
import { Plus, PlusCircle } from 'lucide-react';
import type { CategoryBreakdownItem, FinancialAnalytics } from '@/lib/actions/finances';
import { Card } from '@/components/ui/card';
import { PocketLedgerCard } from './stats-row/pocket-ledger-card';

interface DashboardExpensesCardProps {
  financialAnalytics: FinancialAnalytics | null;
  currentMonth: string;
  onOpenQuickCapture: (prefix: string) => void;
  pocketLedger?: {
    spentAmount: number;
    monthlyAllowance: number;
    remainingAllowance: number;
    allowancePercent: number;
    currentMonth: string;
  };
  todayDateStr?: string;
  className?: string;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function DashboardExpensesCard({
  financialAnalytics,
  currentMonth,
  onOpenQuickCapture,
  pocketLedger,
  todayDateStr = '',
  className = '',
}: DashboardExpensesCardProps) {
  const rawBreakdown = (financialAnalytics?.monthlyCategoryBreakdown ?? []).filter(
    (c) => c.value > 0
  );

  const aggregatedBreakdown: Array<CategoryBreakdownItem & { key: string }> =
    rawBreakdown.length > 3
      ? [
          ...rawBreakdown.slice(0, 2).map((c, idx) => ({
            ...c,
            key: `cat-${idx}-${c.name.toLowerCase()}`,
          })),
          {
            key: 'other-aggregated',
            name: 'Other',
            value: Number(
              rawBreakdown
                .slice(2)
                .reduce((sum, c) => sum + c.value, 0)
                .toFixed(2)
            ),
            color: 'rgb(var(--color-outline))',
            count: rawBreakdown.slice(2).reduce((sum, c) => sum + c.count, 0),
            percentage: 0,
          },
        ]
      : rawBreakdown.map((c, idx) => ({
          ...c,
          key: `cat-${idx}-${c.name.toLowerCase()}`,
        }));

  const categories = aggregatedBreakdown.map((cat, idx) => ({
    key: cat.key,
    name: cat.name,
    strokeColor:
      idx === 0
        ? 'rgb(var(--color-secondary))'
        : idx === 1
        ? 'rgb(var(--color-on-tertiary-container))'
        : 'rgb(var(--color-outline))',
    spend: cat.value,
  }));

  const categoryTotal = categories.reduce((sum, c) => sum + c.spend, 0);
  const totalExpenses = Number((financialAnalytics?.monthlySpent ?? 0).toFixed(2));

  const donutCircumference = 2 * Math.PI * 78;
  const activeCategories = categories.filter((c) => c.spend > 0);
  let cumulativeDonutLength = 0;
  const donutSlices = activeCategories.map((cat) => {
    const fraction = categoryTotal > 0 ? cat.spend / categoryTotal : 0;
    const sliceLen = fraction * donutCircumference;
    const gap = activeCategories.length > 1 ? 3 : 0;
    const dash = Math.max(0, sliceLen - gap);
    const offset = -cumulativeDonutLength;
    cumulativeDonutLength += sliceLen;
    return {
      key: cat.key,
      strokeColor: cat.strokeColor,
      dash,
      circumference: donutCircumference,
      offset,
    };
  });

  return (
    <Card
      as="article"
      padding="none"
      surface="lowest"
      className={`flex h-full min-h-0 flex-1 flex-col justify-between gap-1.5 p-3 lg:py-2.5 lg:px-3.5 min-w-0 ${className}`}
      data-purpose="pocket-money-card"
    >
      {/* Header: Title + circular "+" button (no repeated total) */}
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="font-sans text-title-md font-semibold tracking-tight text-on-surface">
          Expenses
        </h2>

        <button
          type="button"
          onClick={() => onOpenQuickCapture('Expense: ')}
          aria-label="Log quick expense"
          title="Log expense"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-outline-variant/60 text-on-surface-variant transition-colors hover:border-secondary hover:text-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {rawBreakdown.length === 0 ? (
        <div
          className="flex flex-1 min-h-0 flex-col items-center justify-center gap-2 py-2 text-center"
          data-purpose="expenses-empty-state"
        >
          <p className="font-sans text-body-xs font-medium text-on-surface-variant">
            No expenses recorded this month
          </p>
          <button
            type="button"
            onClick={() => onOpenQuickCapture('Expense: ')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-1.5 font-sans text-label-sm font-medium text-on-secondary transition-opacity hover:opacity-95 cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Log first expense</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-1 min-h-0 flex-col sm:flex-row items-stretch sm:items-center gap-3 min-w-0">
          {/* Slim Semantic Donut with Total in Center */}
          <div className="relative flex items-center justify-center shrink-0">
            <svg
              className="h-[clamp(60px,9dvh,96px)] w-[clamp(60px,9dvh,96px)] -rotate-90"
              viewBox="0 0 200 200"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="100"
                cy="100"
                r="78"
                fill="none"
                stroke="rgb(var(--color-surface-container-high))"
                strokeWidth="16"
              />
              {categoryTotal > 0 &&
                donutSlices.map((slice) => (
                  <circle
                    key={slice.key}
                    cx="100"
                    cy="100"
                    r="78"
                    fill="none"
                    stroke={slice.strokeColor}
                    strokeWidth="16"
                    strokeDasharray={`${slice.dash} ${slice.circumference - slice.dash}`}
                    strokeDashoffset={slice.offset}
                    strokeLinecap={activeCategories.length === 1 ? 'butt' : 'round'}
                    className="transition-all duration-500 ease-out"
                  />
                ))}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-outline">
                {currentMonth}
              </span>
              <span
                className="mt-0.5 font-mono text-title-md font-semibold text-on-surface leading-tight"
                style={LINING_NUMS_STYLE}
                data-purpose="expenses-ring-total"
              >
                ₹{Math.round(totalExpenses).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Category Breakdown Pills (full category names, scrolls inside card when overflowed) */}
          <div
            className="flex-1 self-stretch w-full min-w-0 min-h-0 sm:h-full max-h-full overflow-y-auto pr-0.5"
            data-purpose="expenses-category-list"
          >
            <div className="flex min-h-full flex-col justify-center gap-1">
              {categories.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() =>
                    onOpenQuickCapture(
                      cat.key === 'other-aggregated' ? 'Expense: ' : `Expense ${cat.name}: `
                    )
                  }
                  className="flex w-full min-w-0 items-center justify-between gap-2 rounded-full border border-outline-variant/40 bg-surface-container-low/70 px-3 py-1 text-left transition-colors hover:bg-surface-container cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.strokeColor }}
                      aria-hidden="true"
                    />
                    <span className="font-sans text-body-xs sm:text-body-sm font-medium text-on-surface break-words leading-snug">
                      {cat.name}
                    </span>
                  </div>
                  <span
                    className="shrink-0 font-mono text-label-sm text-on-surface-variant"
                    style={LINING_NUMS_STYLE}
                  >
                    ₹{Math.round(cat.spend).toLocaleString('en-IN')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Embedded Pocket Money + Link to Full Finances */}
      {pocketLedger ? (
        <div className="mt-auto shrink-0">
          <PocketLedgerCard
            variant="embedded"
            pocketLedger={pocketLedger}
            todayDateStr={todayDateStr}
          />
        </div>
      ) : (
        <div className="flex items-center justify-between border-t border-outline-variant/30 pt-2 mt-auto shrink-0">
          <span className="font-mono text-label-sm text-outline">
            {totalExpenses === 0 ? `${currentMonth} overview` : `${currentMonth} spending`}
          </span>
          <Link
            href="/finances"
            className="font-mono text-label-sm font-medium text-secondary hover:underline"
          >
            Expenses →
          </Link>
        </div>
      )}
    </Card>
  );
}
