'use client';

import React, { useState, useMemo, useOptimistic, useTransition, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { TransactionWithRelations, FinancialAnalytics } from '@/lib/actions/finances';
import type { Category } from '@/types/database.types';
import type { ProjectOption } from '@/lib/actions/projects-options';
import { formatLedgerDate } from '@/lib/finances/derived';
import { TransactionEditModal } from './transaction-edit-modal';
import {
  Search,
  Pencil,
  Trash2,
  Table as TableIcon,
  LayoutGrid,
  Plus,
  AlertTriangle,
  ChevronDown,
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
      pill: 'bg-rose-50 text-rose-700 border-rose-200/60 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60',
      dot: 'bg-rose-500',
    };
  }
  if (
    norm.includes('juice') ||
    norm.includes('drink') ||
    norm.includes('tea') ||
    norm.includes('chai') ||
    norm.includes('coffee') ||
    norm.includes('transit') ||
    norm.includes('commute')
  ) {
    return {
      pill: norm.includes('transit') || norm.includes('commute')
        ? 'bg-sky-50 text-sky-700 border-sky-200/60 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900/60'
        : 'bg-amber-50 text-amber-700 border-amber-200/60 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60',
      dot: norm.includes('transit') || norm.includes('commute') ? 'bg-sky-500' : 'bg-amber-500',
    };
  }
  if (norm.includes('veg') || norm.includes('fruit')) {
    return {
      pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60',
      dot: 'bg-emerald-500',
    };
  }
  if (
    norm.includes('groc') ||
    norm.includes('supermarket') ||
    norm.includes('provision') ||
    norm.includes('academic') ||
    norm.includes('book') ||
    norm.includes('tech')
  ) {
    return {
      pill: 'bg-teal-50 text-teal-700 border-teal-200/60 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-900/60',
      dot: 'bg-teal-500',
    };
  }
  if (
    norm.includes('metro') ||
    norm.includes('bus') ||
    norm.includes('travel') ||
    norm.includes('auto') ||
    norm.includes('cab')
  ) {
    return {
      pill: 'bg-sky-50 text-sky-700 border-sky-200/60 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900/60',
      dot: 'bg-sky-500',
    };
  }
  if (
    norm.includes('allowance') ||
    norm.includes('pocket money') ||
    norm.includes('salary') ||
    norm.includes('income')
  ) {
    return {
      pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60',
      dot: 'bg-emerald-500',
    };
  }
  return {
    pill: 'bg-surface-container text-on-surface-variant border-outline-variant/50',
    dot: 'bg-outline',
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
  onTabChange,
  activeTimeframe,
  onTimeframeChange,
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

  const handleTabClick = (tab: 'today' | 'this_week' | 'monthly' | 'all') => {
    setCurrentPage(1);
    if (onTabChange) {
      onTabChange(tab);
    } else if (onTimeframeChange) {
      onTimeframeChange(
        tab === 'today'
          ? 'daily'
          : tab === 'this_week'
          ? 'weekly'
          : tab === 'monthly'
          ? 'monthly'
          : 'all'
      );
    }
  };

  // React 19 native useOptimistic: zero-latency row removal from DOM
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

  // Keyboard shortcut listener for Cmd+N / Ctrl+N to open Record Expense Modal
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

  // Unique category filter options from both transactions and configured categories
  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of categories) {
      if (c.name) set.add(c.name);
    }
    for (const tx of optimisticTransactions) {
      if (tx.category?.name) set.add(tx.category.name);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [categories, optimisticTransactions]);

  // Client-side search & category filtering
  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return optimisticTransactions.filter((tx) => {
      if (selectedCategory !== 'all') {
        const catName = tx.category?.name || 'Personal & Misc';
        if (catName !== selectedCategory) return false;
      }
      if (!query) return true;
      const matchDesc = (tx.description || '').toLowerCase().includes(query);
      const matchCat = (tx.category?.name || '').toLowerCase().includes(query);
      const matchProject = (tx.project?.slug || '').toLowerCase().includes(query);
      const matchPayee = (tx.payee_or_source || '').toLowerCase().includes(query);
      return matchDesc || matchCat || matchProject || matchPayee;
    });
  }, [optimisticTransactions, searchQuery, selectedCategory]);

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

  // Dynamic titles aligned with revised Figma "This Month’s Log"
  const timeframeTitle =
    currentTab === 'today'
      ? "Today’s Log"
      : currentTab === 'this_week'
      ? "This Week’s Log"
      : currentTab === 'monthly'
      ? "This Month’s Log"
      : 'All Transactions';

  const timeframePillLabel =
    currentTab === 'today'
      ? 'Today'
      : currentTab === 'this_week'
      ? 'This Week'
      : currentTab === 'monthly'
      ? 'Monthly'
      : 'All Time';

  // KPI Strip Metrics Calculation (for standalone showKpiStrip={true} mode)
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
              <div className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-3.5 shadow-xs">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant">
                  Total Spent
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span
                    id="kpi-total"
                    className="text-base font-semibold font-mono text-on-surface tabular-nums"
                  >
                    {`-${currencySymbol}${totalSpent.toFixed(2)}`}
                  </span>
                  <span className="text-[11px] text-error font-medium">
                    {timeframePillLabel}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-3.5 shadow-xs">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant">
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

              <div className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-3.5 shadow-xs">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant">
                  Top Outlay Category
                </span>
                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${topCategoryBadge.dot}`}
                  />
                  <span className="text-sm font-medium text-on-surface truncate">
                    {topCategoryData.name}{' '}
                    <span className="font-mono text-xs text-on-surface-variant">
                      ({currencySymbol}
                      {topCategoryData.amount.toFixed(0)})
                    </span>
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-3.5 shadow-xs">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-on-surface-variant">
                  Monthly Budget Cap
                </span>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-sm font-semibold font-mono text-on-surface tabular-nums">
                    {budgetUsagePercent.toFixed(1)}%
                  </span>
                  <span className="text-[11px] text-secondary font-medium font-mono">
                    {currencySymbol}
                    {monthlyCap.toLocaleString()} max
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BEGIN: Full-Width Monthly Spending Ledger Card matching Figma 8:512 */}
      <div
        className="overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-xs transition-all duration-300 ease-out"
        data-purpose="ledger-table-wrapper"
      >
        {/* Card Header: Single-row title on Left, Search + Category Filter + Tabs + View Toggle on Right */}
        <div
          className="flex flex-col gap-3 border-b border-outline-variant/30 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
          data-purpose="page-title-banner"
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h2 className="font-serif text-headline-md font-semibold tracking-tight text-on-surface">
              {timeframeTitle}
            </h2>
            <span
              id="record-counter-badge"
              className="inline-flex items-center rounded-full border border-outline-variant/40 bg-surface-container-low px-2.5 py-0.5 font-mono text-[11px] font-medium text-on-surface-variant"
            >
              {`${filteredItems.length} records`}
            </span>
          </div>

          {/* Search, Category Filter, Timeframe Tabs & View Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative w-full sm:w-56">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-on-surface-variant">
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <input
                id="table-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Filter description, category..."
                className="h-9 w-full rounded-lg border border-outline-variant/40 bg-surface-container-low pl-8 pr-3 text-xs text-on-surface placeholder:text-on-surface-variant/70 transition-all focus:border-secondary focus:outline-none focus:ring-1 focus:ring-secondary/40"
              />
            </div>

            {/* Category Filter Dropdown */}
            <div className="relative">
              <select
                aria-label="Filter by category"
                value={selectedCategory}
                onChange={(e) => handleCategorySelect(e.target.value)}
                className="h-9 appearance-none rounded-lg border border-outline-variant/40 bg-surface-container-lowest pl-3 pr-8 text-xs font-medium text-on-surface transition-colors hover:bg-surface-container-low focus:border-secondary focus:outline-none focus:ring-1 focus:ring-secondary/40 cursor-pointer"
              >
                <option value="all">All Categories</option>
                {categoryOptions.map((catName) => (
                  <option key={catName} value={catName}>
                    {catName}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-on-surface-variant"
                aria-hidden="true"
              />
            </div>

            {/* Timeframe Filter Tabs */}
            <div
              className="inline-flex rounded-lg border border-outline-variant/40 bg-surface-container-low p-0.5"
              role="tablist"
              aria-label="Spending timeframe filter"
            >
              {[
                { id: 'today', label: 'Today' },
                { id: 'this_week', label: 'This Week' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'all', label: 'All Feed' },
              ].map((tab) => {
                const isActive = currentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`table-tab-${tab.id}`}
                    aria-selected={isActive}
                    aria-controls="finances-ledger-table"
                    tabIndex={isActive ? 0 : -1}
                    onClick={() =>
                      handleTabClick(
                        tab.id as 'today' | 'this_week' | 'monthly' | 'all'
                      )
                    }
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-surface-container-lowest text-on-surface shadow-2xs font-semibold'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* View Switcher (Table / Grid) */}
            {onViewModeChange && (
              <div className="inline-flex rounded-lg border border-outline-variant/40 bg-surface-container-low p-0.5">
                <button
                  type="button"
                  onClick={() => onViewModeChange('table')}
                  title="Table View"
                  aria-label="Table View"
                  className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-surface-container-lowest text-on-surface shadow-2xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <TableIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onViewModeChange('cards')}
                  title="Grid Cards View"
                  aria-label="Grid Cards View"
                  className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                    viewMode === 'cards'
                      ? 'bg-surface-container-lowest text-on-surface shadow-2xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Standalone Record CTA when mounted outside FinancesClientView */}
            {onRecordExpense && showKpiStrip && (
              <button
                type="button"
                onClick={onRecordExpense}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-secondary px-3 text-xs font-medium text-on-secondary shadow-xs transition-opacity hover:opacity-95 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add expense</span>
              </button>
            )}
          </div>
        </div>

        {/* Table Body */}
        <div className="min-h-[420px] overflow-x-auto overflow-y-hidden">
          <table
            className="w-full border-collapse text-left"
            id="spending-ledger-table"
          >
            <thead>
              <tr className="select-none border-b border-outline-variant/40 bg-surface-container-low text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                <th className="w-[140px] px-4 py-3 sm:px-6" scope="col">
                  Date
                </th>
                <th className="min-w-[220px] px-4 py-3 sm:px-6" scope="col">
                  Description
                </th>
                <th className="w-[170px] px-4 py-3 sm:px-6" scope="col">
                  Category
                </th>
                <th className="w-[150px] px-4 py-3 sm:px-6" scope="col">
                  Project
                </th>
                <th
                  className="w-[140px] px-4 py-3 text-right sm:px-6"
                  scope="col"
                >
                  Amount
                </th>
                <th
                  className="w-[90px] px-4 py-3 pr-6 text-right sm:px-6"
                  scope="col"
                >
                  Actions
                </th>
              </tr>
            </thead>

            <AnimatePresence mode="wait" initial={false}>
              <motion.tbody
                key={safeCurrentPage}
                className="divide-y divide-outline-variant/25 text-sm"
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
                      <p className="text-sm font-medium text-on-surface">
                        No transactions found
                      </p>
                      <p className="mt-1 text-xs text-on-surface-variant">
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
                          className="group transition-colors duration-150 hover:bg-surface-container-low/60"
                        >
                          {/* Date */}
                          <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-on-surface-variant sm:px-6">
                            {formatLedgerDate(row.date)}
                          </td>

                          {/* Description & Optional Merchant/Payee */}
                          <td className="whitespace-nowrap px-4 py-3.5 font-medium text-on-surface sm:px-6">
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
                          <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                            {row.category ? (
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.pill}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                                />
                                <span>{row.category.name}</span>
                              </span>
                            ) : (
                              <span className="font-light text-on-surface-variant">
                                —
                              </span>
                            )}
                          </td>

                          {/* Project */}
                          <td className="whitespace-nowrap px-4 py-3.5 font-light text-on-surface-variant sm:px-6">
                            {row.project ? (
                              <span className="font-mono text-xs text-on-surface-variant">
                                #{row.project.slug}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>

                          {/* Amount */}
                          <td
                            className={`whitespace-nowrap px-4 py-3.5 text-right font-mono font-semibold tabular-nums sm:px-6 ${
                              isIncome ? 'text-secondary' : 'text-on-surface'
                            }`}
                          >
                            {`${isIncome ? '+' : '-'}${currencySymbol}${parsedAmount.toFixed(2)}`}
                          </td>

                          {/* Actions (Edit & Delete) */}
                          <td className="whitespace-nowrap px-4 py-3.5 text-right sm:px-6">
                            <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                              <button
                                type="button"
                                onClick={() => handleEditClick(row)}
                                title="Edit entry"
                                aria-label={`Edit ${row.description}`}
                                className="rounded-md p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteClick(row.id)}
                                title="Delete entry"
                                aria-label={`Delete ${row.description}`}
                                className="rounded-md p-1.5 text-on-surface-variant transition-colors hover:bg-error-container hover:text-on-error-container cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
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

        {/* Table Footer & Pagination */}
        <div
          className="flex flex-col items-center justify-between gap-4 border-t border-outline-variant/40 bg-surface-container-low/70 px-4 py-3.5 text-xs sm:flex-row sm:px-6"
          data-purpose="table-pagination"
        >
          <p
            className="font-mono text-on-surface-variant"
            id="pagination-status"
          >
            Showing{' '}
            <span className="font-semibold text-on-surface">
              {filteredItems.length === 0 ? 0 : startIndex + 1}
            </span>
            –
            <span
              className="font-semibold text-on-surface"
              id="current-visible-count"
            >
              {Math.min(startIndex + itemsPerPage, filteredItems.length)}
            </span>{' '}
            of{' '}
            <span
              className="font-semibold text-on-surface"
              id="total-count-label"
            >
              {filteredItems.length}
            </span>{' '}
            entries
          </p>

          <GlassPagination className="mx-0 w-auto justify-center sm:justify-end">
            <GlassPaginationContent>
              <GlassPaginationItem>
                <GlassPaginationPrevious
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
                      <GlassPaginationEllipsis />
                    </GlassPaginationItem>
                  );
                }

                return (
                  <GlassPaginationItem key={page}>
                    <GlassPaginationLink
                      isActive={safeCurrentPage === page}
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
      </div>

      {/* Micro-hint & Sync Status */}
      <div className="flex items-center justify-between px-2 text-[11px] text-on-surface-variant">
        <div className="flex items-center gap-2">
          <kbd className="rounded border border-outline-variant/50 bg-surface-container-lowest px-1.5 py-0.5 font-mono text-[10px] text-on-surface-variant">
            ⌘ + N
          </kbd>
          <span>to quickly log an expense</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-secondary" />
          <span>Auto-synced</span>
        </div>
      </div>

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