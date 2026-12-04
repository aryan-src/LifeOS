'use client';

import React, { useOptimistic, useTransition, useState, useMemo } from 'react';
import { Folder, Trash2, AlertTriangle, Search, Filter, Pencil } from 'lucide-react';
import type { TransactionWithRelations } from '@/lib/actions/finances';
import { formatCurrency } from '@/lib/utils/format';
import { getTodayDate, getYesterdayDate, formatCalendarDate } from '@/lib/utils/date';
import { resolveSemanticCategoryColor } from '@/lib/finances/derived';

export type TimeFilterTab = 'today' | 'this_week' | 'monthly' | 'all';

interface StudentExpenseFeedProps {
  transactions: TransactionWithRelations[];
  activeTab?: TimeFilterTab;
  currentDate?: string;
  onDelete: (id: string) => Promise<{ success: boolean; error?: string }>;
  onEdit?: (tx: TransactionWithRelations) => void;
  currencySymbol?: string;
  selectedCategory?: string;
  onCategoryChange?: (category: string) => void;
  hideFilterBar?: boolean;
}

const CATEGORY_EMOJIS: Record<string, string> = {
  Grocery: '🛒',
  Groceries: '🛒',
  Stationary: '📚',
  'Junk Food': '🍕',
  Vegetable: '🥦',
  Fruits: '🍎',
  Juice: '🧃',
  'Personal & Misc': '☕',
  Allowance: '💵',
  Commute: '🚌',
  Subscription: '🎧',
};

export function StudentExpenseFeed({
  transactions: initialTransactions,
  activeTab,
  currentDate,
  onDelete,
  onEdit,
  currencySymbol = '₹',
  selectedCategory: controlledCategory,
  onCategoryChange,
  hideFilterBar = false,
}: StudentExpenseFeedProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [internalCategoryFilter, setInternalCategoryFilter] = useState<string>('all');
  const [, startTransition] = useTransition();

  const selectedCategoryFilter =
    controlledCategory !== undefined ? controlledCategory : internalCategoryFilter;

  const handleCategoryFilterChange = (value: string) => {
    if (onCategoryChange) {
      onCategoryChange(value);
    } else {
      setInternalCategoryFilter(value);
    }
  };

  // React 19 native useOptimistic: zero-latency deletion from the DOM
  const [optimisticTransactions, setOptimisticTransactions] = useOptimistic(
    initialTransactions,
    (state, deletedId: string) => state.filter((tx) => tx.id !== deletedId)
  );

  const handleDeleteClick = (id: string) => {
    setErrorMessage(null);
    startTransition(async () => {
      setOptimisticTransactions(id);
      const res = await onDelete(id);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to delete transaction. Reverted.');
      }
    });
  };

  const todayStr = useMemo(() => {
    return currentDate || getTodayDate();
  }, [currentDate]);

  const yesterdayStr = useMemo(() => {
    return getYesterdayDate();
  }, []);

  // Filter transactions by search and category (timeframe already scoped by parent)
  const filteredTransactions = useMemo(() => {
    return optimisticTransactions.filter((tx) => {
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesDesc = tx.description.toLowerCase().includes(query);
        const matchesPayee = tx.payee_or_source?.toLowerCase().includes(query) || false;
        const matchesProject = tx.project?.slug.toLowerCase().includes(query) || false;
        const matchesCategory = tx.category?.name.toLowerCase().includes(query) || false;
        if (!matchesDesc && !matchesPayee && !matchesProject && !matchesCategory) {
          return false;
        }
      }

      if (selectedCategoryFilter !== 'all') {
        if ((tx.category?.name || 'Personal & Misc') !== selectedCategoryFilter) {
          return false;
        }
      }

      return true;
    });
  }, [optimisticTransactions, searchQuery, selectedCategoryFilter]);

  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>();
    for (const t of optimisticTransactions) {
      if (t.category?.name) {
        cats.add(t.category.name);
      }
    }
    return Array.from(cats).sort((a, b) => a.localeCompare(b));
  }, [optimisticTransactions]);

  const groupedTransactions = useMemo(() => {
    const groups: { label: string; date: string; items: TransactionWithRelations[]; total: number }[] = [];
    const map = new Map<string, { label: string; date: string; items: TransactionWithRelations[]; total: number }>();

    for (const tx of filteredTransactions) {
      let label = formatCalendarDate(tx.date, 'medium') || tx.date;
      if (tx.date === todayStr) {
        label = 'Today';
      } else if (tx.date === yesterdayStr) {
        label = 'Yesterday';
      }

      let group = map.get(tx.date);
      if (!group) {
        group = { label, date: tx.date, items: [], total: 0 };
        map.set(tx.date, group);
        groups.push(group);
      }

      group.items.push(tx);
      if (tx.type === 'income') {
        group.total += Math.abs(tx.amount);
      } else {
        group.total -= Math.abs(tx.amount);
      }
    }

    return groups;
  }, [filteredTransactions, todayStr, yesterdayStr]);

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div className="flex items-center justify-between rounded-xl border border-error/30 bg-error-container p-3 text-xs text-on-error-container">
          <div className="flex items-center gap-2">
            <AlertTriangle size={14} />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="font-mono hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      {!hideFilterBar && (
        <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search expenses, meals, project tags..."
              className="w-full rounded-xl border border-outline-variant/40 bg-surface-container-low py-2 pl-9 pr-3.5 text-xs text-on-surface placeholder:text-on-surface-variant/70 focus:border-secondary focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter size={14} className="text-on-surface-variant" />
            <select
              aria-label="Filter cards by category"
              value={selectedCategoryFilter}
              onChange={(e) => handleCategoryFilterChange(e.target.value)}
              className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3 py-2 text-xs text-on-surface focus:border-secondary focus:outline-none cursor-pointer"
            >
              <option value="all">All Categories</option>
              {uniqueCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredTransactions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-outline-variant/50 bg-surface-container-lowest p-12 text-center">
          <p className="text-sm font-medium text-on-surface">
            No expenses recorded for this period
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-on-surface-variant">
            {activeTab === 'today'
              ? "You haven't logged any expenses for today yet. Use Add expense above to record today's entry."
              : 'Try clearing filters or search to view more records.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedTransactions.map((group) => (
            <div key={group.date} className="space-y-2.5">
              {/* Group Date Header */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-on-surface">
                    {group.label}
                  </h4>
                  {group.label !== group.date && (
                    <span className="font-mono text-[10px] text-on-surface-variant">
                      ({group.date})
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {group.items.length} {group.items.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              {/* Transactions in Group */}
              <div className="divide-y divide-outline-variant/40 overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest">
                {group.items.map((tx, idx) => {
                  const isIncome = tx.type === 'income' || tx.amount > 0;
                  const absAmount = Math.abs(tx.amount);
                  const catName = tx.category?.name || 'Personal & Misc';
                  const emoji = CATEGORY_EMOJIS[catName] || '🏷️';
                  const semanticColor = resolveSemanticCategoryColor(
                    tx.category?.color,
                    idx
                  );

                  return (
                    <div
                      key={tx.id}
                      className="group flex items-center justify-between p-3.5 transition-colors hover:bg-surface-container-low/60"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-outline-variant/40 bg-surface-container-low text-lg">
                          <span>{emoji}</span>
                        </div>

                        <div className="flex min-w-0 flex-col">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-xs font-semibold text-on-surface">
                              {tx.description}
                            </span>

                            {tx.project && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-outline-variant/40 bg-surface-container-low px-1.5 py-0.5 font-mono text-[10px] font-medium text-on-surface-variant">
                                <Folder size={10} />
                                #{tx.project.slug}
                              </span>
                            )}
                          </div>

                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-on-surface-variant">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: semanticColor }}
                              />
                              <span>{catName}</span>
                            </span>
                            {tx.payee_or_source && (
                              <>
                                <span>•</span>
                                <span>{tx.payee_or_source}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3 pl-4">
                        <span
                          suppressHydrationWarning
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            isIncome ? 'text-secondary' : 'text-on-surface'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {currencySymbol}
                          {formatCurrency(absAmount)}
                        </span>

                        <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                          {onEdit && (
                            <button
                              type="button"
                              onClick={() => onEdit(tx)}
                              className="rounded-lg p-1.5 text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface cursor-pointer"
                              title="Edit entry"
                            >
                              <Pencil size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(tx.id)}
                            className="rounded-lg p-1.5 text-on-surface-variant transition hover:bg-error-container hover:text-on-error-container cursor-pointer"
                            title="Delete entry"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}