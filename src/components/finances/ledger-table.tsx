'use client';

import React, { useState, useMemo, useOptimistic, useTransition, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { TransactionWithRelations, FinancialAnalytics } from '@/lib/actions/finances';
import type { Category } from '@/types/database.types';
import type { ProjectOption } from '@/lib/actions/projects-options';
import {
  formatLedgerDate,
  extractExpenseCategories,
  filterTransactionsBySearchAndCategory,
  sortExpenseTransactions,
  type ExpenseSortOrder,
} from '@/lib/finances/derived';
import { RecentExpensesControls } from './recent-expenses-controls';
import { TransactionEditModal } from './transaction-edit-modal';
import {
  Pencil,
  Trash2,
  Plus,
  AlertTriangle,
} from 'lucide-react';
import {
  GlassPagination,
  GlassPaginationContent,
  GlassPaginationItem,
  GlassPaginationLink,
  GlassPaginationPrevious,
  GlassPaginationNext,
  GlassPaginationEllipsis,
} from '@/components/ui/glass-pagination';

export interface LedgerTableProps {
  transactions: TransactionWithRelations[];
  categories?: Category[];
  projects?: ProjectOption[];
  onDelete: (id: string) => Promise<{ success: boolean; error?: string }>;
  onEdit?: (tx: TransactionWithRelations) => void;
  onOptimisticUpdate?: (updatedTx: TransactionWithRelations) => void;
  currencySymbol?: string;
  activeTab?: 'today' | 'this_week' | 'monthly' | 'all';
  onTabChange?: (tab: 'today' | 'this_week' | 'monthly' | 'all') => void;
  activeTimeframe?: string;
  onTimeframeChange?: (tf: string) => void;
  viewMode?: 'table' | 'cards';
  onViewModeChange?: (mode: 'table' | 'cards') => void;
  onRecordExpense?: () => void;
  analytics?: FinancialAnalytics;
  showKpiStrip?: boolean;
  selectedCategory?: string;
  onCategoryChange?: (category: string) => void;
}

type OptimisticAction =
  | { type: 'delete'; id: string }
  | { type: 'update'; updatedTx: TransactionWithRelations };

export function getCategoryBadge(name?: string | null) {
  const norm = (name || '').toLowerCase();
  if (
    norm.includes('junk') ||
    norm.includes('snack') ||
    norm.includes('fast food') ||
    norm.includes('noodles')
  ) {
    return {
      pill: 'fin-badge-red',
      dot: 'fin-dot-red',
    };
  }
  if (
    norm.includes('veg') ||
    norm.includes('fruit') ||
    norm.includes('groc') ||
    norm.includes('supermarket') ||
    norm.includes('provision') ||
    norm.includes('academic') ||
    norm.includes('book') ||
    norm.includes('tech') ||
    norm.includes('allowance') ||
    norm.includes('pocket money') ||
    norm.includes('salary') ||
    norm.includes('income')
  ) {
    return {
      pill: 'fin-badge-teal',
      dot: 'fin-dot-brand',
    };
  }
  if (
    norm.includes('juice') ||
    norm.includes('drink') ||
    norm.includes('tea') ||
    norm.includes('chai') ||
    norm.includes('coffee') ||
    norm.includes('food') ||
    norm.includes('canteen')
  ) {
    return {
      pill: 'fin-badge-sage',
      dot: 'fin-dot-muted',
    };
  }
  return {
    pill: 'fin-badge-sage',
    dot: 'fin-dot-muted',
  };
}

export function getPaginationPages(
  currentPage: number,
  totalPages: number
): (number | 'ellipsis-start' | 'ellipsis-end')[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, 'ellipsis-end', totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis-start', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, 'ellipsis-start', currentPage - 1, currentPage, currentPage + 1, 'ellipsis-end', totalPages];
}

export function LedgerTable({
  transactions: initialTransactions,
  categories = [],
  projects = [],
  onDelete,
  onEdit,
  onOptimisticUpdate,
  currencySymbol = '₹',
  activeTab,
  activeTimeframe,
  viewMode = 'table',
  onViewModeChange,
  onRecordExpense,
  analytics,
  showKpiStrip = true,
  selectedCategory: controlledCategory,
  onCategoryChange,
}: LedgerTableProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ExpenseSortOrder>('date_desc');
  const [internalCategory, setInternalCategory] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [internalEditingTx, setInternalEditingTx] =
    useState<TransactionWithRelations | null>(null);
  const itemsPerPage = 10;
  const [, startTransition] = useTransition();

  const selectedCategory =
    controlledCategory !== undefined ? controlledCategory : internalCategory;

  const handleCategorySelect = (value: string) => {
    setCurrentPage(1);
    if (onCategoryChange) {
      onCategoryChange(value);
    } else {
      setInternalCategory(value);
    }
  };

  const currentTab: 'today' | 'this_week' | 'monthly' | 'all' =
    activeTab ||
    (activeTimeframe === 'daily'
      ? 'today'
      : activeTimeframe === 'weekly'
      ? 'this_week'
      : activeTimeframe === 'monthly'
      ? 'monthly'
      : 'all');

  const [optimisticTransactions, setOptimisticTransactions] = useOptimistic(
    initialTransactions,
    (state, action: OptimisticAction) => {
      if (action.type === 'delete') {
        return state.filter((tx) => tx.id !== action.id);
      }
      if (action.type === 'update') {
        return state.map((tx) =>
          tx.id === action.updatedTx.id ? action.updatedTx : tx
        );
      }
      return state;
    }
  );

  const handleDeleteClick = (id: string) => {
    setErrorMessage(null);
    startTransition(async () => {
      setOptimisticTransactions({ type: 'delete', id });
      const res = await onDelete(id);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to delete transaction. Reverted.');
      }
    });
  };

  const handleEditClick = (tx: TransactionWithRelations) => {
    if (onEdit) {
      onEdit(tx);
    } else {
      setInternalEditingTx(tx);
    }
  };

  const handleInternalOptimisticUpdate = (
    updatedTx: TransactionWithRelations
  ) => {
    setOptimisticTransactions({ type: 'update', updatedTx });
    onOptimisticUpdate?.(updatedTx);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onRecordExpense?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onRecordExpense]);

  const categoryOptions = useMemo(
    () => extractExpenseCategories(categories, optimisticTransactions),
    [categories, optimisticTransactions]
  );

  const filteredItems = useMemo(() => {
    const filtered = filterTransactionsBySearchAndCategory(
      optimisticTransactions,
      searchQuery,
      selectedCategory
    );
    return sortExpenseTransactions(filtered, sortBy);
  }, [optimisticTransactions, searchQuery, selectedCategory, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const paginatedTransactions = filteredItems.slice(
    startIndex,
    startIndex + itemsPerPage
  );
  const paginationPages = useMemo(
    () => getPaginationPages(safeCurrentPage, totalPages),
    [safeCurrentPage, totalPages]
  );

  const timeframeTitle =
    currentTab === 'today'
      ? "Today’s Expenses"
      : currentTab === 'this_week'
      ? "This Week’s Expenses"
      : 'Recent Expenses';

  const timeframePillLabel =
    currentTab === 'today'
      ? 'Today'
      : currentTab === 'this_week'
      ? 'This Week'
      : currentTab === 'monthly'
      ? 'Monthly'
      : 'All';

  const totalSpent = useMemo(() => {
    return optimisticTransactions
      .filter((t) => t.type === 'expense' || (t.type !== 'income' && t.amount < 0))
      .reduce((acc, t) => acc + Math.abs(parseFloat(String(t.amount || 0))), 0);
  }, [optimisticTransactions]);

  const currentDateStr = analytics?.currentDate || '2026-10-19';
  const dayOfMonth = parseInt(currentDateStr.split('-')[2] || '19', 10);
  const dailyAverage = totalSpent / Math.max(1, dayOfMonth);

  const topCategoryData = useMemo(() => {
    const catMap: Record<string, number> = {};
    for (const t of optimisticTransactions) {
      if (t.type === 'income') continue;
      const catName = t.category?.name || 'Personal & Misc';
      catMap[catName] =
        (catMap[catName] || 0) + Math.abs(parseFloat(String(t.amount || 0)));
    }
    const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) return { name: 'None', amount: 0 };
    return { name: entries[0][0], amount: entries[0][1] };
  }, [optimisticTransactions]);

  const monthlyCap =
    analytics?.monthlyAllowance && analytics.monthlyAllowance > 0
      ? analytics.monthlyAllowance
      : 5000;
  const budgetUsagePercent = Math.min(100, (totalSpent / monthlyCap) * 100);
  const topCategoryBadge = getCategoryBadge(topCategoryData.name);

  return (
    <div className="flex w-full flex-col gap-4">
      {errorMessage && (
        <div className="flex items-center justify-between rounded-xl border border-error/30 bg-error-container p-3 text-xs text-on-error-container">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-xs hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Optional standalone KPI Strip (shown only when showKpiStrip={true}) */}
      <AnimatePresence initial={false}>
        {showKpiStrip && (
          <motion.div
            key="ledger-kpi-strip"
            initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
            animate={{ opacity: 1, height: 'auto', overflow: 'visible' }}
            exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
            transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
          >
            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-3"
              data-purpose="quick-metrics"
            >
              <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-4">
                <span className="font-sans text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant">
                  Total Spent
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span
                    id="kpi-total"
                    className="text-base font-semibold font-mono text-on-surface tabular-nums"
                  >
                    {`-${currencySymbol}${totalSpent.toFixed(2)}`}
                  </span>
                  <span className="font-mono text-[11px] text-error font-medium">
                    {timeframePillLabel}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-4">
                <span className="font-sans text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant">
                  Daily Average
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-base font-semibold font-mono text-on-surface tabular-nums">
                    {`${currencySymbol}${dailyAverage.toFixed(2)}`}
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    / day
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-4">
                <span className="font-sans text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant">
                  Top Outlay Category
                </span>
                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${topCategoryBadge.dot}`}
                  />
                  <span className="text-sm font-medium text-on-surface truncate">
                    {topCategoryData.name}{' '}
                    <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                      ({currencySymbol}
                      {topCategoryData.amount.toFixed(0)})
                    </span>
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-4">
                <span className="font-sans text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant">
                  Monthly Budget Cap
                </span>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-sm font-semibold font-mono text-on-surface tabular-nums">
                    {budgetUsagePercent.toFixed(1)}%
                  </span>
                  <span className="text-[11px] text-secondary font-medium font-mono tabular-nums">
                    {currencySymbol}
                    {monthlyCap.toLocaleString()} max
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Full-Width Table Card: Recent Expenses */}
      <section
        className="border rounded-2xl shadow-sm overflow-hidden flex flex-col"
        data-purpose="ledger-table-wrapper"
      >
        {/* Forest Green Header Bar with Integrated Filter & View Controls */}
        <div
          data-purpose="expenses-forest-header"
          className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0"
        >
          <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
            {timeframeTitle}
          </h2>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            {onRecordExpense && showKpiStrip && (
              <button
                type="button"
                onClick={onRecordExpense}
                style={{ color: 'var(--fin-on-header-forest)' }}
                className="inline-flex items-center gap-1 rounded-full border border-white/40 px-3 py-1 font-sans text-[12px] leading-4 font-medium hover:opacity-90 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add expense</span>
              </button>
            )}

            <RecentExpensesControls
              searchQuery={searchQuery}
              onSearchChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategorySelect}
              categoryOptions={categoryOptions}
              sortBy={sortBy}
              onSortChange={(val) => {
                setSortBy(val);
                setCurrentPage(1);
              }}
              viewMode={viewMode}
              onViewModeChange={onViewModeChange}
            />
          </div>
        </div>

        {/* Expense Records Table */}
        <div
          className="min-h-[420px] overflow-x-auto overflow-y-hidden"
          tabIndex={0}
          role="region"
          aria-label="Recent expenses table"
        >
          <table
            className="w-full text-left border-collapse"
            id="spending-ledger-table"
          >
            <thead>
              <tr
                data-purpose="finances-table-head-row"
                className="select-none border-y font-sans text-[12px] leading-4 uppercase tracking-wider font-medium"
              >
                <th className="w-[140px] px-4 py-2 font-medium" scope="col">
                  DATE
                </th>
                <th className="min-w-[220px] px-4 py-2 font-medium" scope="col">
                  ITEM
                </th>
                <th className="w-[170px] px-4 py-2 font-medium" scope="col">
                  CATEGORY
                </th>
                <th className="w-[140px] px-4 py-2 font-medium" scope="col">
                  PROJECT
                </th>
                <th className="w-[140px] px-4 py-2 font-medium text-right" scope="col">
                  AMOUNT
                </th>
                <th className="w-[90px] px-4 py-2 font-medium text-right" scope="col">
                  ACTIONS
                </th>
              </tr>
            </thead>

            <AnimatePresence mode="wait" initial={false}>
              <motion.tbody
                key={safeCurrentPage}
                className="divide-y divide-outline-variant/40 font-sans text-[13px] leading-[18px] text-on-surface"
                id="ledger-table-body"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  transition: { duration: 0.15 },
                }}
                transition={{ duration: 0.18 }}
              >
                {paginatedTransactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-24 text-center text-on-surface-variant"
                    >
                      <p className="font-sans text-[14px] leading-5 font-medium text-on-surface">
                        No transactions found
                      </p>
                      <p className="mt-1 font-sans text-[13px] leading-[18px] text-on-surface-variant">
                        {searchQuery || selectedCategory !== 'all'
                          ? 'Try adjusting your search or category filter'
                          : 'Record a new expense to start tracking'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  <AnimatePresence mode="popLayout" initial={false}>
                    {paginatedTransactions.map((row, index) => {
                      const isIncome = row.type === 'income' || row.amount > 0;
                      const parsedAmount = Math.abs(
                        parseFloat(String(row.amount || 0))
                      );
                      const badge = getCategoryBadge(row.category?.name);

                      return (
                        <motion.tr
                          key={row.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{
                            opacity: 0,
                            y: -4,
                            transition: { duration: 0.15 },
                          }}
                          transition={{
                            type: 'spring',
                            stiffness: 260,
                            damping: 25,
                            delay: Math.min(index * 0.02, 0.2),
                          }}
                          className="group transition-colors"
                        >
                          {/* Date */}
                          <td className="px-4 py-3 font-mono text-[11px] leading-4 text-on-surface-variant whitespace-nowrap tabular-nums">
                            {formatLedgerDate(row.date)}
                          </td>

                          {/* Item */}
                          <td className="px-4 py-3 font-sans text-[14px] leading-5 font-medium text-on-surface whitespace-nowrap">
                            <div className="flex flex-col">
                              <span>{row.description}</span>
                              {row.payee_or_source && (
                                <span className="text-[11px] font-normal text-on-surface-variant">
                                  {row.payee_or_source}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Category */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            {row.category ? (
                              <span
                                className={`border rounded-full px-2 py-0.5 inline-flex items-center gap-1 font-mono text-[11px] leading-4 font-medium ${badge.pill}`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}
                                  aria-hidden="true"
                                />
                                <span>{row.category.name}</span>
                              </span>
                            ) : (
                              <span className="text-on-surface-variant">—</span>
                            )}
                          </td>

                          {/* Project */}
                          <td className="px-4 py-3 text-on-surface-variant whitespace-nowrap">
                            {row.project ? (
                              <span className="font-mono text-[11px] text-on-surface-variant">
                                #{row.project.slug}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>

                          {/* Amount */}
                          <td
                            className={`px-4 py-3 text-right font-mono text-[13px] leading-[18px] font-medium tabular-nums whitespace-nowrap ${
                              isIncome ? 'fin-text-primary' : 'text-on-surface'
                            }`}
                          >
                            {`${isIncome ? '+' : '-'}${currencySymbol}${parsedAmount.toFixed(2)}`}
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1 opacity-75 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                              <button
                                type="button"
                                onClick={() => handleEditClick(row)}
                                title="Edit entry"
                                aria-label={`Edit ${row.description}`}
                                className="rounded-md p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteClick(row.id)}
                                title="Delete entry"
                                aria-label={`Delete ${row.description}`}
                                className="rounded-md p-1.5 text-on-surface-variant transition-colors hover:bg-error-container hover:text-on-error-container cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                )}
              </motion.tbody>
            </AnimatePresence>
          </table>
        </div>

        {/* Pagination Footer */}
        <div
          className="border-t fin-hairline px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          data-purpose="table-pagination"
        >
          <span
            className="font-mono text-[11px] leading-4 text-on-surface-variant tabular-nums"
            id="pagination-status"
          >
            Showing{' '}
            <strong className="text-on-surface font-semibold">
              {filteredItems.length === 0 ? 0 : startIndex + 1}
              –
              {Math.min(startIndex + itemsPerPage, filteredItems.length)}
            </strong>{' '}
            of{' '}
            <strong className="text-on-surface font-semibold" id="total-count-label">
              {filteredItems.length}
            </strong>
          </span>

          <GlassPagination className="mx-0 w-auto justify-center sm:justify-end">
            <GlassPaginationContent>
              <GlassPaginationItem>
                <GlassPaginationPrevious
                  className="size-7 text-[11px]"
                  disabled={safeCurrentPage <= 1}
                  onClick={(e) => {
                    e.preventDefault();
                    if (safeCurrentPage > 1) setCurrentPage((p) => p - 1);
                  }}
                />
              </GlassPaginationItem>

              {paginationPages.map((page, index) => {
                if (typeof page === 'string') {
                  return (
                    <GlassPaginationItem key={`ellipsis-${index}`}>
                      <GlassPaginationEllipsis className="size-7" />
                    </GlassPaginationItem>
                  );
                }

                const isActivePage = safeCurrentPage === page;

                return (
                  <GlassPaginationItem key={page}>
                    <GlassPaginationLink
                      className="size-7 text-[11px] font-mono"
                      data-purpose={isActivePage ? 'finances-page-active' : undefined}
                      isActive={isActivePage}
                      onClick={(e) => {
                        e.preventDefault();
                        setCurrentPage(page);
                      }}
                    >
                      {page}
                    </GlassPaginationLink>
                  </GlassPaginationItem>
                );
              })}

              <GlassPaginationItem>
                <GlassPaginationNext
                  className="size-7 text-[11px]"
                  disabled={safeCurrentPage >= totalPages}
                  onClick={(e) => {
                    e.preventDefault();
                    if (safeCurrentPage < totalPages) setCurrentPage((p) => p + 1);
                  }}
                />
              </GlassPaginationItem>
            </GlassPaginationContent>
          </GlassPagination>
        </div>
      </section>

      {/* Standalone edit modal if mounted directly without external handler */}
      {internalEditingTx && (
        <TransactionEditModal
          isOpen={true}
          transaction={internalEditingTx}
          categories={categories}
          projects={projects}
          onClose={() => setInternalEditingTx(null)}
          onOptimisticUpdate={handleInternalOptimisticUpdate}
        />
      )}
    </div>
  );
}

export default LedgerTable;
