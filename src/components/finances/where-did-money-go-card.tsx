'use client';

import React from 'react';
import { Wallet } from 'lucide-react';
import { formatCurrency } from '@/lib/utils/format';
import { resolveSemanticCategoryColor } from '@/lib/finances/derived';
import { EmptyState } from '@/components/ui/empty-state';

export interface CategoryOutflowItem {
  name: string;
  value: number;
  color?: string;
  percentage?: number;
  count?: number;
}

export interface WhereDidMoneyGoCardProps {
  currencySymbol?: string;
  totalSpent?: number;
  categoryBreakdown?: CategoryOutflowItem[];
  subtitle?: string;
  className?: string;
  selectedCategory?: string;
  onSelectCategory?: (categoryName: string) => void;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function WhereDidMoneyGoCard({
  currencySymbol = '₹',
  categoryBreakdown,
  className = '',
  selectedCategory,
  onSelectCategory,
}: WhereDidMoneyGoCardProps) {
  const activeCategories: CategoryOutflowItem[] = (categoryBreakdown || []).filter(
    (c) => c.value > 0
  );
  const hasData = activeCategories.length > 0;

  const totalCalculated = activeCategories.reduce((sum, c) => sum + c.value, 0);

  const categoriesWithPercent = activeCategories.map((cat, idx) => {
    const rawPercent =
      cat.percentage ??
      (totalCalculated > 0 ? Math.round((cat.value / totalCalculated) * 100) : 0);
    const safeColor = resolveSemanticCategoryColor(cat.color, idx);

    return {
      ...cat,
      percentage: rawPercent,
      color: safeColor,
    };
  });

  const topListItems = categoriesWithPercent.slice(0, 5);

  return (
    <article
      data-purpose="category-breakdown-card"
      className={`h-full border rounded-2xl shadow-sm flex flex-col overflow-hidden ${className}`}
    >
      {/* Forest Green Header */}
      <div
        data-purpose="expenses-forest-header"
        className="px-4 py-2 flex items-center justify-between gap-2 shrink-0"
      >
        <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
          Categories
        </h2>
        {selectedCategory && selectedCategory !== 'all' && onSelectCategory && (
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="font-mono text-[11px] leading-4 hover:underline cursor-pointer"
          >
            Clear filter
          </button>
        )}
      </div>

      {!hasData ? (
        <div className="px-4 py-6 flex flex-1 items-center justify-center">
          <EmptyState
            compact={true}
            icon={<Wallet className="h-5 w-5" />}
            title="No expenses yet"
            description="Recorded expenses will automatically group by category here."
            className="border-none bg-transparent"
          />
        </div>
      ) : (
        <ul
          aria-label="Category Spending Breakdown"
          className="px-4 py-3 flex-1 flex flex-col justify-start gap-4"
        >
          {topListItems.map((cat, idx) => {
            const isSelected = selectedCategory === cat.name;
            const rowInner = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-2 font-sans text-[13px] leading-[18px] text-on-surface">
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>

                  <span
                    className="font-mono text-[11px] leading-4 text-on-surface-variant tabular-nums shrink-0"
                    style={LINING_NUMS_STYLE}
                  >
                    <strong className="font-semibold text-on-surface">
                      {`${currencySymbol}${formatCurrency(cat.value)}`}
                    </strong>{' '}
                    {`(${cat.percentage}%)`}
                  </span>
                </div>

                <div
                  className="w-full h-1.5 fin-track-bg rounded-full overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(0, cat.percentage))}%`,
                      backgroundColor: cat.color,
                    }}
                  />
                </div>
              </>
            );

            return (
              <li key={`cat-${idx}-${cat.name}`}>
                {onSelectCategory ? (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectCategory(isSelected ? 'all' : cat.name)
                    }
                    className={`flex w-full flex-col gap-1.5 rounded-lg px-1.5 py-1 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-secondary/10 ring-1 ring-secondary/30'
                        : 'hover:bg-surface-container-low/80'
                    }`}
                  >
                    {rowInner}
                  </button>
                ) : (
                  <div className="flex flex-col gap-1.5">{rowInner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}

export default WhereDidMoneyGoCard;
