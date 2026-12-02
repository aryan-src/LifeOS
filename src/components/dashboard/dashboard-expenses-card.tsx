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

  const donutCircumference = 2 * Math.PI * 56;
  const activeCategories = categories.filter((c) => c.spend > 0);
  let cumulativeDonutLength = 0;
  const donutSlices = activeCategories.map((cat) => {
    const fraction = categoryTotal > 0 ? cat.spend / categoryTotal : 0;
    const sliceLen = fraction * donutCircumference;
    const gap = activeCategories.length > 1 ? 11 : 0;
    const dash = activeCategories.length > 1 ? Math.max(2, sliceLen - gap) : Math.max(0, sliceLen);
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
      className={`flex h-full min-h-0 flex-1 flex-col justify-between gap-1.5 lg:gap-[clamp(6px,1dvh,10px)] p-3 lg:px-4 lg:py-[clamp(8px,1.4dvh,15px)] min-w-0 !border-outline-variant overflow-y-auto ${className}`}
      data-purpose="pocket-money-card"
    >
      {/* Header: Title on left + monthly total & circular "+" button on right */}
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="font-sans text-title-md font-semibold tracking-tight text-on-surface">
          Expenses
        </h2>

        <div className="flex shrink-0 items-center gap-2.5">
          <span
            className="font-mono text-[clamp(15px,2.1dvh,19px)] font-bold leading-none tracking-tight text-on-surface"
            style={LINING_NUMS_STYLE}
            data-purpose="expenses-header-total"
          >
            ₹{Math.round(totalExpenses).toLocaleString('en-IN')}
          </span>
          <button
            type="button"
            onClick={() => onOpenQuickCapture('Expense: ')}
            aria-label="Log quick expense"
            title="Log expense"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-primary transition-colors hover:border-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            <Plus className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-sans text-label-sm font-medium text-on-primary transition-opacity hover:opacity-95 cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Log first expense</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-1 min-h-0 flex-col sm:flex-row items-center justify-between gap-3 lg:gap-4 min-w-0">
          {/* Thick Semantic Donut with Empty Center */}
          <div className="relative flex items-center justify-center shrink-0">
            <svg
              className="h-[clamp(72px,13dvh,128px)] w-[clamp(72px,13dvh,128px)] -rotate-90"
              viewBox="0 0 128 128"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="64"
                cy="64"
                r="56"
                fill="none"
                stroke="rgb(var(--color-surface-container-high))"
                strokeWidth="10.24"
              />
              {categoryTotal > 0 &&
                donutSlices.map((slice) => (
                  <circle
                    key={slice.key}
                    cx="64"
                    cy="64"
                    r="56"
                    fill="none"
                    stroke={slice.strokeColor}
                    strokeWidth="10.24"
                    strokeDasharray={`${slice.dash} ${slice.circumference - slice.dash}`}
                    strokeDashoffset={slice.offset}
                    strokeLinecap={activeCategories.length === 1 ? 'butt' : 'round'}
                    className="transition-all duration-500 ease-out"
                  />
                ))}
            </svg>
          </div>

          {/* Category Breakdown Pills (full category names, scrolls inside card when overflowed) */}
          <div
            className="flex-1 w-full min-w-0 min-h-0 max-h-full overflow-y-auto pr-0.5"
            data-purpose="expenses-category-list"
          >
            <div className="flex flex-col justify-center gap-[clamp(4px,0.9dvh,10px)]">
              {categories.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() =>
                    onOpenQuickCapture(
                      cat.key === 'other-aggregated' ? 'Expense: ' : `Expense ${cat.name}: `
                    )
                  }
                  className="flex w-full min-w-0 items-center justify-between gap-2 rounded-full border border-outline-variant bg-background px-3 py-[clamp(4px,0.85dvh,8.5px)] text-left transition-colors hover:bg-surface-container cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.strokeColor }}
                      aria-hidden="true"
                    />
                    <span className="font-sans text-[12px] font-medium text-on-surface break-words leading-tight">
                      {cat.name}
                    </span>
                  </div>
                  <span
                    className="shrink-0 font-mono text-[11px] font-medium text-outline"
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
        <div className="flex items-center justify-between border-t border-outline-variant/60 pt-1.5 mt-auto shrink-0">
          <span className="font-mono text-[11px] text-outline">
            {totalExpenses === 0 ? `${currentMonth} overview` : `${currentMonth} spending`}
          </span>
          <Link
            href="/finances"
            className="font-mono text-[11px] font-medium text-primary hover:underline"
          >
            Expenses →
          </Link>
        </div>
      )}
    </Card>
  );
}
