'use client';

import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import type { FinancialAnalytics } from '@/lib/actions/finances';
import { Card } from '@/components/ui/card';
import SpendingRing, {
  type SpendingCategory,
} from '@/components/dashboard/spending-ring';

interface DashboardExpensesCardProps {
  financialAnalytics: FinancialAnalytics | null;
  currentMonth: string;
  onOpenSmartInput: (prefix: string) => void;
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

type CategoryStyle = Pick<SpendingCategory, 'stroke' | 'dot'>;

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

const NAMED_CATEGORY_STYLES: Record<string, CategoryStyle> = {
  grocery: {
    stroke: 'stroke-[#3f7a62] dark:stroke-[#5fa386]',
    dot: 'bg-[#3f7a62] dark:bg-[#5fa386]',
  },
  groceries: {
    stroke: 'stroke-[#3f7a62] dark:stroke-[#5fa386]',
    dot: 'bg-[#3f7a62] dark:bg-[#5fa386]',
  },
  'food & canteen': {
    stroke: 'stroke-[#b8613f] dark:stroke-[#d4825f]',
    dot: 'bg-[#b8613f] dark:bg-[#d4825f]',
  },
  other: {
    stroke: 'stroke-[#5f6b64] dark:stroke-[#8a968f]',
    dot: 'bg-[#5f6b64] dark:bg-[#8a968f]',
  },
};

// Muted green / clay / slate-grey palette for additional categories
const EXTRA_CATEGORY_PALETTE: CategoryStyle[] = [
  {
    stroke: 'stroke-[#518472] dark:stroke-[#74ab97]',
    dot: 'bg-[#518472] dark:bg-[#74ab97]',
  },
  {
    stroke: 'stroke-[#9f6a4f] dark:stroke-[#c58e72]',
    dot: 'bg-[#9f6a4f] dark:bg-[#c58e72]',
  },
  {
    stroke: 'stroke-[#6b7a6f] dark:stroke-[#91a196]',
    dot: 'bg-[#6b7a6f] dark:bg-[#91a196]',
  },
  {
    stroke: 'stroke-[#2f5e4b] dark:stroke-[#4f8b73]',
    dot: 'bg-[#2f5e4b] dark:bg-[#4f8b73]',
  },
  {
    stroke: 'stroke-[#c67c5c] dark:stroke-[#de9b7e]',
    dot: 'bg-[#c67c5c] dark:bg-[#de9b7e]',
  },
  {
    stroke: 'stroke-[#78827d] dark:stroke-[#9da7a2]',
    dot: 'bg-[#78827d] dark:bg-[#9da7a2]',
  },
];

export function DashboardExpensesCard({
  financialAnalytics,
  onOpenSmartInput,
  className = '',
}: DashboardExpensesCardProps) {
  const categories = useMemo<SpendingCategory[]>(() => {
    const rawBreakdown = financialAnalytics?.monthlyCategoryBreakdown ?? [];
    const grouped = new Map<string, number>();

    for (const item of rawBreakdown) {
      const name = item?.name?.trim() || 'Other';
      const amount = Number(item?.value ?? 0);
      if (!Number.isFinite(amount) || amount <= 0) continue;
      grouped.set(name, Number(((grouped.get(name) ?? 0) + amount).toFixed(2)));
    }

    let extraIndex = 0;
    return Array.from(grouped.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, amount]) => {
        const preset = NAMED_CATEGORY_STYLES[name.toLowerCase()];
        const style =
          preset ??
          EXTRA_CATEGORY_PALETTE[extraIndex++ % EXTRA_CATEGORY_PALETTE.length];
        return {
          name,
          amount,
          stroke: style.stroke,
          dot: style.dot,
        };
      });
  }, [financialAnalytics?.monthlyCategoryBreakdown]);

  const totalExpenses = useMemo(
    () => categories.reduce((sum, cat) => sum + cat.amount, 0),
    [categories]
  );

  return (
    <Card
      as="article"
      padding="none"
      surface="lowest"
      className={`flex h-full min-h-[249px] flex-1 flex-col overflow-hidden min-w-0 !border-outline-variant ${className}`}
      data-purpose="pocket-money-card"
    >
      {/* Forest Green Header Bar */}
      <div
        data-purpose="dashboard-forest-header"
        className="px-4 py-2 flex shrink-0 items-center justify-between gap-2"
      >
        <h2
          data-purpose="dashboard-forest-header-title"
          className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold"
        >
          Expenses
        </h2>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className="font-mono text-[11px] leading-4 tabular-nums"
            style={LINING_NUMS_STYLE}
            data-purpose="expenses-header-total"
          >
            ₹{Math.round(totalExpenses).toLocaleString('en-IN')}
          </span>
          <button
            type="button"
            data-purpose="dashboard-header-plus-btn"
            onClick={() => onOpenSmartInput('Expense: ')}
            aria-label="Log quick expense"
            title="Log expense"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="flex flex-1 min-w-0 items-center justify-center px-4 py-3"
        data-purpose="expenses-ring-body"
      >
        <SpendingRing
          categories={categories}
          className="max-[359px]:flex-col [&>ul]:max-[359px]:w-full [&>ul]:max-[359px]:flex-none"
        />
      </div>
    </Card>
  );
}
