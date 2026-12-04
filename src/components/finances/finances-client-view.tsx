'use client';

import React, { useState, useTransition, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { ExpensesSummaryRow } from './expenses-summary-row';
import { ExpensesPaceChart } from './expenses-pace-chart';
import { WhereDidMoneyGoCard } from './where-did-money-go-card';
import { LedgerTable } from './ledger-table';
import { RecentExpensesControls } from './recent-expenses-controls';
import { StudentExpenseFeed } from './student-expense-feed';
import { RecordExpenseModal } from './record-expense-modal';
import { TransactionEditModal } from './transaction-edit-modal';
import {
  deleteTransaction,
  type TransactionWithRelations,
  type FinancialAnalytics,
} from '@/lib/actions/finances';
import type { Category } from '@/types/database.types';
import type { ProjectOption } from '@/lib/actions/projects-options';
import {
  computeExpensesSummary,
  computePreviousWeekSpent,
  extractExpenseCategories,
  filterTransactionsBySearchAndCategory,
  formatMonthHeading,
  resolveSemanticCategoryColor,
  sortExpenseTransactions,
  type ExpenseSortOrder,
} from '@/lib/finances/derived';
import { PageTitle } from '@/components/ui/page-title';
import './finances-viewport.css';
import {
  AlertTriangle,
  CheckCircle2,
  BarChart2,
  Plus,
  Calendar,
  ChevronDown,
  Settings,
} from 'lucide-react';
import { getTodayDate } from '@/lib/utils/date';

export type TimeFilterTab = 'today' | 'this_week' | 'monthly' | 'all';

export interface FinancesClientViewProps {
  initialTransactions: TransactionWithRelations[];
  analytics: FinancialAnalytics;
  categories: Category[];
  projects: ProjectOption[];
}

function getWeekRange(dateStr: string): { startOfWeek: string; endOfWeek: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const day = date.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(date);
  monday.setDate(date.getDate() + diffToMonday);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const format = (dt: Date) => {
    const year = dt.getFullYear();
    const month = String(dt.getMonth() + 1).padStart(2, '0');
    const dayOfMonth = String(dt.getDate()).padStart(2, '0');
    return `${year}-${month}-${dayOfMonth}`;
  };

  return {
    startOfWeek: format(monday),
    endOfWeek: format(sunday),
  };
}

export function FinancesClientView({
  initialTransactions,
  analytics,
  categories,
  projects,
}: FinancesClientViewProps) {
  const [transactions, setTransactions] = useState(initialTransactions);
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);

  const [isChartsVisible, setIsChartsVisible] = useState(true);
  const [activeTab, setActiveTab] = useState<TimeFilterTab>('monthly');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cardsSearchQuery, setCardsSearchQuery] = useState<string>('');
  const [cardsSortBy, setCardsSortBy] = useState<ExpenseSortOrder>('date_desc');
  const [isMonthMenuOpen, setIsMonthMenuOpen] = useState(false);
  const monthMenuRef = useRef<HTMLDivElement>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [editingTransaction, setEditingTransaction] =
    useState<TransactionWithRelations | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);
  const [, startTransition] = useTransition();

  const todayStr = analytics.currentDate || getTodayDate();
  const currentYearMonth = todayStr.substring(0, 7);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentYearMonth);

  useEffect(() => {
    setTransactions(initialTransactions);
  }, [initialTransactions]);

  useEffect(() => {
    setSelectedMonth(currentYearMonth);
  }, [currentYearMonth]);

  useEffect(() => {
    if (!isMonthMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (monthMenuRef.current && !monthMenuRef.current.contains(e.target as Node)) {
        setIsMonthMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMonthMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isMonthMenuOpen]);

  const availableMonths = useMemo(() => {
    const months = new Set<string>([currentYearMonth]);
    for (const t of transactions) {
      if (t.date && /^\d{4}-\d{2}/.test(t.date)) {
        months.add(t.date.substring(0, 7));
      }
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [transactions, currentYearMonth]);

  const handleTabChange = (tab: TimeFilterTab) => {
    startTransition(() => {
      setActiveTab(tab);
    });
  };

  const handleViewModeChange = (mode: 'cards' | 'table') => {
    startTransition(() => {
      setViewMode(mode);
    });
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleDelete = async (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    const res = await deleteTransaction(id);
    if (!res.success) {
      setErrorMessage(res.error || 'Failed to delete transaction.');
      setTransactions(initialTransactions);
    } else {
      showToast('Expense removed', 'success');
    }
    return res;
  };

  const handleOptimisticUpdate = (updatedTx: TransactionWithRelations) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === updatedTx.id ? updatedTx : t))
    );
    showToast('Transaction updated successfully', 'success');
  };

  const handleOptimisticCreate = (newTx: TransactionWithRelations) => {
    setTransactions((prev) => [newTx, ...prev]);
  };

  const handleError = (errorMsg: string) => {
    setTransactions(initialTransactions);
    showToast(errorMsg, 'error');
  };

  const monthlyBaseline =
    analytics.monthlyAllowance > 0 ? analytics.monthlyAllowance : 0;

  const [selectedYearStr, selectedMonthStr] = selectedMonth.split('-');
  const totalDaysInSelectedMonth = useMemo(() => {
    const y = parseInt(selectedYearStr || '2026', 10);
    const m = parseInt(selectedMonthStr || '12', 10);
    return new Date(y, m, 0).getDate() || 30;
  }, [selectedYearStr, selectedMonthStr]);

  const recordedCyclesCount = useMemo(() => {
    const months = new Set<string>();
    months.add(currentYearMonth);
    for (const t of transactions) {
      if (t.date) {
        months.add(t.date.substring(0, 7));
      }
    }
    return Math.max(1, months.size);
  }, [transactions, currentYearMonth]);

  const filteredLimit = useMemo(() => {
    if (monthlyBaseline <= 0) return 0;
    switch (activeTab) {
      case 'today':
        return Number((monthlyBaseline / totalDaysInSelectedMonth).toFixed(2));
      case 'this_week':
        return Number((monthlyBaseline / 4).toFixed(2));
      case 'monthly':
        return monthlyBaseline;
      case 'all':
        return monthlyBaseline * recordedCyclesCount;
      default:
        return monthlyBaseline;
    }
  }, [activeTab, monthlyBaseline, totalDaysInSelectedMonth, recordedCyclesCount]);

  const filteredTransactions = useMemo(() => {
    if (activeTab === 'all') return transactions;

    if (activeTab === 'today') {
      return transactions.filter((t) => t.date === todayStr);
    }

    if (activeTab === 'this_week') {
      const { startOfWeek, endOfWeek } = getWeekRange(todayStr);
      const trailing7Set = new Set(
        analytics.weeklyDays?.map((d) => d.date) || []
      );
      return transactions.filter(
        (t) =>
          (t.date >= startOfWeek && t.date <= endOfWeek) ||
          trailing7Set.has(t.date)
      );
    }

    if (activeTab === 'monthly') {
      return transactions.filter((t) => t.date.startsWith(selectedMonth));
    }

    return transactions;
  }, [transactions, activeTab, todayStr, selectedMonth, analytics.weeklyDays]);

  const filteredSpent = useMemo(() => {
    return filteredTransactions
      .filter((t) => t.type === 'expense' || (t.type !== 'income' && t.amount < 0))
      .reduce((acc, t) => acc + Math.abs(Number(t.amount || 0)), 0);
  }, [filteredTransactions]);

  const filteredCategoryBreakdown = useMemo(() => {
    const catMap: Record<string, { value: number; count: number; color?: string }> = {};
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') continue;
      const catName = tx.category?.name || 'Personal & Misc';
      const catColor = tx.category?.color ?? undefined;
      if (!catMap[catName]) {
        catMap[catName] = { value: 0, count: 0, color: catColor };
      }
      catMap[catName].value += Math.abs(Number(tx.amount || 0));
      catMap[catName].count += 1;
    }
    const totalSpent = Object.values(catMap).reduce((sum, c) => sum + c.value, 0);
    return Object.entries(catMap)
      .map(([name, data], idx) => ({
        name,
        value: Number(data.value.toFixed(2)),
        count: data.count,
        color: resolveSemanticCategoryColor(data.color, idx),
        percentage: totalSpent > 0 ? Math.round((data.value / totalSpent) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions]);

  const derivedSummary = useMemo(
    () =>
      computeExpensesSummary({
        totalSpent: filteredSpent,
        monthlyLimit: filteredLimit,
        currentDate: todayStr,
        daysLeftOverride:
          activeTab === 'monthly'
            ? selectedMonth === currentYearMonth
              ? analytics.daysLeftInMonth
              : 1
            : undefined,
        weeklyDays: analytics.weeklyDays || [],
      }),
    [
      filteredSpent,
      filteredLimit,
      todayStr,
      activeTab,
      selectedMonth,
      currentYearMonth,
      analytics.daysLeftInMonth,
      analytics.weeklyDays,
    ]
  );

  const previousWeekTotal = useMemo(
    () => computePreviousWeekSpent(transactions, todayStr),
    [transactions, todayStr]
  );

  const currencySymbol = analytics.currencySymbol || '₹';
  const monthHeading = formatMonthHeading(`${selectedMonth}-01`);

  const overviewTitle =
    activeTab === 'today'
      ? 'Daily Summary'
      : activeTab === 'this_week'
      ? 'Weekly Summary'
      : activeTab === 'all'
      ? 'All-Time Summary'
      : 'Monthly Summary';

  return (
    <div
      data-purpose="finances-stage"
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
    >
      <div
        data-purpose="finances-viewport-container"
        className="flex w-full flex-col px-4 py-4 sm:px-6 lg:py-4 transition-colors"
      >
        <div
          data-purpose="finances-workspace"
          className="flex w-full flex-col gap-5 min-w-0"
        >
          {/* Page Header Row */}
          <section
            aria-label="Expenses page header"
            data-purpose="workspace-header"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <PageTitle className="!text-[26px] !leading-[32px] lg:!text-[34px] lg:!leading-[42px] !font-bold !tracking-[-0.5px]">
              Expenses
            </PageTitle>

            <div className="flex flex-wrap items-center gap-2">
              {/* Month / Billing Cycle Selector Pill */}
              <div className="relative" ref={monthMenuRef}>
                <button
                  type="button"
                  data-purpose="finances-header-pill-btn"
                  onClick={() => setIsMonthMenuOpen((prev) => !prev)}
                  aria-haspopup="listbox"
                  aria-expanded={isMonthMenuOpen}
                  aria-label="Select billing month"
                  className="border rounded-full px-3 py-2 inline-flex items-center gap-2 font-sans text-[12px] leading-4 font-medium shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                  <span>{monthHeading}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-on-surface-variant transition-transform ${
                      isMonthMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isMonthMenuOpen && (
                  <div
                    role="listbox"
                    aria-label="Available billing months"
                    className="absolute right-0 z-40 mt-1.5 min-w-[190px] rounded-2xl border border-outline-variant bg-surface-container-lowest p-1.5 shadow-ambient"
                  >
                    {availableMonths.map((ym) => {
                      const label = formatMonthHeading(`${ym}-01`);
                      const isActive = ym === selectedMonth && activeTab === 'monthly';
                      return (
                        <button
                          key={ym}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onClick={() => {
                            setSelectedMonth(ym);
                            setActiveTab('monthly');
                            setIsMonthMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-sans text-body-sm transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-secondary/10 font-semibold text-secondary'
                              : 'text-on-surface hover:bg-surface-container-low'
                          }`}
                        >
                          <span>{label}</span>
                          {ym === currentYearMonth && (
                            <span className="font-mono text-[10px] text-on-surface-variant">
                              Current
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Hide charts pill button */}
              <button
                type="button"
                id="toggle-charts-btn"
                data-purpose={
                  isChartsVisible ? 'finances-header-pill-btn' : 'finances-primary-btn'
                }
                onClick={() => setIsChartsVisible((prev) => !prev)}
                className="border rounded-full px-3 py-2 inline-flex items-center gap-1.5 font-sans text-[12px] leading-4 font-medium shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
              >
                <BarChart2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isChartsVisible ? 'Hide charts' : 'Show charts'}</span>
              </button>

              {/* Add expense primary pill button */}
              <button
                type="button"
                data-purpose="finances-primary-btn"
                onClick={() => setIsRecordModalOpen(true)}
                className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full font-sans text-[12px] leading-4 font-medium hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-opacity cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add expense</span>
              </button>

              {/* Settings circular button */}
              <Link
                href="/settings"
                data-purpose="finances-header-pill-btn"
                aria-label="Budget settings"
                title="Expense settings"
                className="w-9 h-9 rounded-full border flex items-center justify-center shadow-sm hover:opacity-90 transition-opacity"
              >
                <Settings className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* Global Error Banner */}
          {errorMessage && (
            <div className="flex items-center justify-between rounded-2xl border border-error/30 bg-error-container p-3.5 font-sans text-body-sm font-medium text-on-error-container">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="font-mono text-label-sm hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Top 3-Column Bento Row (3 / 5 / 4 cols) */}
          <AnimatePresence initial={false}>
            {isChartsVisible && (
              <motion.div
                key="finances-chart-section"
                initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
                animate={{ opacity: 1, height: 'auto', overflow: 'visible' }}
                exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              >
                <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12">
                  <div className="lg:col-span-3">
                    <ExpensesSummaryRow
                      summary={derivedSummary}
                      currencySymbol={currencySymbol}
                      overviewTitle={overviewTitle}
                    />
                  </div>
                  <div className="lg:col-span-5">
                    <ExpensesPaceChart
                      weeklyDays={analytics.weeklyDays || []}
                      safeDailyPace={derivedSummary.safeDailyPace}
                      paceStatusText={derivedSummary.paceStatusText}
                      currencySymbol={currencySymbol}
                      previousWeekTotal={previousWeekTotal}
                    />
                  </div>
                  <div className="lg:col-span-4">
                    <WhereDidMoneyGoCard
                      currencySymbol={currencySymbol}
                      totalSpent={filteredSpent}
                      categoryBreakdown={filteredCategoryBreakdown}
                      selectedCategory={selectedCategory}
                      onSelectCategory={(cat) => setSelectedCategory(cat)}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Full-Width Table / Cards Surface */}
          {viewMode === 'table' ? (
            <LedgerTable
              transactions={filteredTransactions}
              categories={categories}
              projects={projects}
              onDelete={handleDelete}
              onEdit={(tx) => setEditingTransaction(tx)}
              onOptimisticUpdate={handleOptimisticUpdate}
              currencySymbol={currencySymbol}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              viewMode={viewMode}
              onViewModeChange={handleViewModeChange}
              onRecordExpense={() => setIsRecordModalOpen(true)}
              analytics={analytics}
              showKpiStrip={false}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
            />
          ) : (
            <section
              data-purpose="expenses-cards-surface"
              className="border rounded-2xl shadow-sm overflow-hidden flex flex-col"
            >
              <div
                data-purpose="expenses-forest-header"
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0"
              >
                <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
                  {activeTab === 'today'
                    ? "Today’s Expenses"
                    : activeTab === 'this_week'
                    ? "This Week’s Expenses"
                    : 'Recent Expenses'}
                </h2>

                <RecentExpensesControls
                  searchQuery={cardsSearchQuery}
                  onSearchChange={setCardsSearchQuery}
                  selectedCategory={selectedCategory}
                  onCategoryChange={setSelectedCategory}
                  categoryOptions={extractExpenseCategories(categories, filteredTransactions)}
                  sortBy={cardsSortBy}
                  onSortChange={setCardsSortBy}
                  viewMode={viewMode}
                  onViewModeChange={handleViewModeChange}
                />
              </div>

              <div className="p-4">
                <StudentExpenseFeed
                  transactions={sortExpenseTransactions(
                    filterTransactionsBySearchAndCategory(
                      filteredTransactions,
                      cardsSearchQuery,
                      selectedCategory
                    ),
                    cardsSortBy
                  )}
                  activeTab={activeTab}
                  currentDate={analytics.currentDate}
                  onDelete={handleDelete}
                  onEdit={(tx) => setEditingTransaction(tx)}
                  currencySymbol={currencySymbol}
                  selectedCategory={selectedCategory}
                  onCategoryChange={setSelectedCategory}
                  hideFilterBar={true}
                />
              </div>
            </section>
          )}

          {/* Record Expense Modal */}
          <RecordExpenseModal
            isOpen={isRecordModalOpen}
            onClose={() => setIsRecordModalOpen(false)}
            categories={categories}
            projects={projects}
            onSuccess={() => {
              showToast('Expense recorded', 'success');
            }}
            onOptimisticCreate={handleOptimisticCreate}
            currencySymbol={currencySymbol}
          />

          {/* Edit Transaction Modal */}
          <TransactionEditModal
            isOpen={editingTransaction !== null}
            transaction={editingTransaction}
            categories={categories}
            projects={projects}
            onClose={() => setEditingTransaction(null)}
            onOptimisticUpdate={handleOptimisticUpdate}
            onError={handleError}
          />

          {/* Toast Notification */}
          {toast && (
            <div
              role="status"
              className="fixed bottom-24 right-6 z-50 flex items-center gap-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest/95 px-4 py-3 font-sans text-body-sm font-medium text-on-surface shadow-ambient backdrop-blur-xl"
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-error" aria-hidden="true" />
              )}
              <span>{toast.message}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
