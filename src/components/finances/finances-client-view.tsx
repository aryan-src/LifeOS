'use client';

import React, { useState, useTransition, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { ExpensesSummaryRow } from './expenses-summary-row';
import { ExpensesPaceChart } from './expenses-pace-chart';
import { WhereDidMoneyGoCard } from './where-did-money-go-card';
import { LedgerTable } from './ledger-table';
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
  formatMonthHeading,
  resolveSemanticCategoryColor,
} from '@/lib/finances/derived';
import { PageTitle, PageHeader } from '@/components/ui/page-title';
import {
  AlertTriangle,
  CheckCircle2,
  BarChart2,
  Table as TableIcon,
  LayoutGrid,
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
    const m = parseInt(selectedMonthStr || '11', 10);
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
      ? 'Daily Overview'
      : activeTab === 'this_week'
      ? 'Weekly Overview'
      : activeTab === 'all'
      ? 'All-Time Overview'
      : 'Monthly Overview';

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 pb-8">
      {/* Expenses Page Header matching Dashboard hairline header */}
      <PageHeader
        className="mb-2 pb-4 sm:flex-col sm:items-stretch md:flex-row md:items-center"
        data-purpose="workspace-header"
      >
        <PageTitle>Expenses</PageTitle>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Month / Billing Cycle Selector Dropdown */}
          <div className="relative" ref={monthMenuRef}>
            <button
              type="button"
              onClick={() => setIsMonthMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={isMonthMenuOpen}
              aria-label="Select billing month"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-3.5 py-2 text-on-surface shadow-xs transition-colors hover:bg-surface-container-low cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
            >
              <Calendar className="h-4 w-4 text-on-surface-variant" aria-hidden="true" />
              <span className="font-sans text-body-sm font-medium">{monthHeading}</span>
              <ChevronDown
                className={`h-4 w-4 text-on-surface-variant transition-transform ${
                  isMonthMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isMonthMenuOpen && (
              <div
                role="listbox"
                aria-label="Available billing months"
                className="absolute right-0 z-40 mt-1.5 min-w-[190px] rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-1.5 shadow-lg"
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
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left font-sans text-body-sm transition-colors cursor-pointer ${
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

          <button
            type="button"
            id="toggle-charts-btn"
            onClick={() => setIsChartsVisible((prev) => !prev)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 font-sans text-body-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 ${
              isChartsVisible
                ? 'border-outline-variant/60 bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                : 'border-primary bg-primary text-on-primary'
            }`}
          >
            <BarChart2 className="h-4 w-4" aria-hidden="true" />
            <span>{isChartsVisible ? 'Hide charts' : 'Show charts'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsRecordModalOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-secondary px-4 font-sans text-body-sm font-medium text-on-secondary shadow-xs transition-opacity hover:opacity-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add expense</span>
          </button>

          <Link
            href="/settings"
            aria-label="Budget settings"
            title="Budget & allowance settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-outline-variant/40 bg-surface-container-lowest text-on-surface-variant shadow-xs transition-colors hover:bg-surface-container-low hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </PageHeader>

      {/* Global Error Banner */}
      {errorMessage && (
        <div className="flex items-center justify-between rounded-xl border border-error/30 bg-error-container p-3.5 font-sans text-body-sm font-medium text-on-error-container">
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

      {/* Collapsible 3-Column Bento Analytics Row (3 / 5 / 4 grid matching Figma) */}
      <AnimatePresence initial={false}>
        {isChartsVisible && (
          <motion.div
            key="finances-chart-section"
            initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
            animate={{ opacity: 1, height: 'auto', overflow: 'visible' }}
            exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
          >
            <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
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

      {/* Distinct Horizontal Partition matching Figma 8:511 */}
      <hr className="border-t border-outline-variant/40" />

      {/* Monthly Spending Ledger Table or Card Feed */}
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
        <div className="flex flex-col gap-4 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-5 shadow-xs sm:p-6">
          <div className="flex flex-col justify-between gap-3 border-b border-outline-variant/30 pb-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-serif text-headline-md font-semibold tracking-tight text-on-surface">
                {activeTab === 'monthly'
                  ? 'This Month’s Log'
                  : activeTab === 'today'
                  ? 'Today’s Log'
                  : activeTab === 'this_week'
                  ? 'This Week’s Log'
                  : 'All Transactions'}
              </h2>
              <span className="inline-flex items-center rounded-full border border-outline-variant/40 bg-surface-container-low px-2.5 py-0.5 font-mono text-[11px] font-medium text-on-surface-variant">
                {`${filteredTransactions.length} records`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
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
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleTabChange(tab.id as TimeFilterTab)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                        isActive
                          ? 'bg-surface-container-lowest font-semibold text-on-surface shadow-2xs'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex rounded-lg border border-outline-variant/40 bg-surface-container-low p-0.5">
                <button
                  type="button"
                  onClick={() => handleViewModeChange('table')}
                  title="Table View"
                  aria-label="Table View"
                  className="rounded-md p-1.5 text-on-surface-variant transition-colors hover:text-on-surface cursor-pointer"
                >
                  <TableIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleViewModeChange('cards')}
                  title="Grid Cards View"
                  aria-label="Grid Cards View"
                  className="rounded-md bg-surface-container-lowest p-1.5 text-on-surface shadow-2xs transition-colors cursor-pointer"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <StudentExpenseFeed
            transactions={filteredTransactions}
            activeTab={activeTab}
            currentDate={analytics.currentDate}
            onDelete={handleDelete}
            onEdit={(tx) => setEditingTransaction(tx)}
            currencySymbol={currencySymbol}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
          />
        </div>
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
          className="fixed bottom-24 right-6 z-50 flex items-center gap-2.5 rounded-xl border border-outline-variant/50 bg-surface-container-lowest/95 px-4 py-3 font-sans text-body-sm font-medium text-on-surface shadow-ambient backdrop-blur-xl"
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
  );
}