'use client';

import React from 'react';
import { Wallet } from 'lucide-react';
import { formatCurrency } from '@/lib/utils/format';
import { resolveSemanticCategoryColor } from '@/lib/finances/derived';
import { Card } from '@/components/ui/card';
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
    <Card
      as="article"
      padding="md"
      surface="lowest"
      data-purpose="category-breakdown-card"
      className={`flex h-full flex-col justify-start gap-4 ${className}`}
    >
      {/* Header matching revised Figma Categories card */}
      <header className="flex items-center justify-between gap-2 border-b border-outline-variant/30 pb-3">
        <h2 className="font-serif text-headline-sm font-semibold tracking-tight text-on-surface">
          Categories
        </h2>
        {selectedCategory && selectedCategory !== 'all' && onSelectCategory && (
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="font-mono text-label-sm text-secondary hover:underline cursor-pointer"
          >
            Clear filter
          </button>
        )}
      </header>

      {!hasData ? (
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            compact={true}
            icon={<Wallet className="h-5 w-5" />}
            title="No expenses yet"
            description="Recorded expenses will automatically group by category here."
          />
        </div>
      ) : (
        <ul
          aria-label="Category Spending Breakdown"
          className="flex flex-col justify-start gap-4 py-1"
        >
          {topListItems.map((cat, idx) => {
            const isSelected = selectedCategory === cat.name;
            const rowInner = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate font-sans text-body-sm font-medium text-on-surface">
                      {cat.name}
                    </span>
                  </div>

                  <div
                    className="flex shrink-0 items-baseline gap-1 font-mono text-label-sm"
                    style={LINING_NUMS_STYLE}
                  >
                    <span className="font-semibold text-on-surface">
                      {`${currencySymbol}${formatCurrency(cat.value)}`}
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      {`(${cat.percentage}%)`}
                    </span>
                  </div>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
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
    </Card>
  );
}

export default WhereDidMoneyGoCard;