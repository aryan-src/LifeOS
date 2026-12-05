import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { LedgerTable, getCategoryBadge, getPaginationPages } from '@/components/finances/ledger-table';
import { FinancesClientView } from '@/components/finances/finances-client-view';
import { sortExpenseTransactions } from '@/lib/finances/derived';
import type { TransactionWithRelations, FinancialAnalytics } from '@/lib/actions/finances';

describe('LifeOSLedgerTable Component & Helpers', () => {
  const mockTransactions: TransactionWithRelations[] = [
    {
      id: 'tx-1',
      user_id: 'user-1',
      project_id: 'proj-1',
      category_id: 'cat-1',
      amount: -167,
      type: 'expense',
      description: 'Noodles',
      date: '2026-10-19',
      payee_or_source: 'Canteen',
      created_at: '2026-10-19T10:00:00Z',
      category: { id: 'cat-1', name: 'Junk Food', color: '#f97316' },
      project: { id: 'proj-1', title: 'College Outing', slug: 'college-outing' },
    },
    {
      id: 'tx-2',
      user_id: 'user-1',
      project_id: null,
      category_id: 'cat-2',
      amount: -40,
      type: 'expense',
      description: 'Cold Coffee',
      date: '2026-10-19',
      payee_or_source: null,
      created_at: '2026-10-19T11:00:00Z',
      category: { id: 'cat-2', name: 'Juice', color: '#eab308' },
      project: null,
    },
  ];

  it('correctly maps category styles and dots for Stitch semantic tokens', () => {
    const junkBadge = getCategoryBadge('Junk Food');
    expect(junkBadge.pill).toContain('fin-badge-red');
    expect(junkBadge.dot).toContain('fin-dot-red');

    const juiceBadge = getCategoryBadge('Juice');
    expect(juiceBadge.pill).toContain('fin-badge-sage');
    expect(juiceBadge.dot).toContain('fin-dot-muted');

    const vegBadge = getCategoryBadge('Vegetable');
    expect(vegBadge.pill).toContain('fin-badge-teal');
    expect(vegBadge.dot).toContain('fin-dot-brand');

    const grocBadge = getCategoryBadge('Grocery');
    expect(grocBadge.pill).toContain('fin-badge-teal');
    expect(grocBadge.dot).toContain('fin-dot-brand');

    const foodBadge = getCategoryBadge('Food & Canteen');
    expect(foodBadge.pill).toContain('fin-badge-sage');
    expect(foodBadge.dot).toContain('fin-dot-muted');
  });

  it('renders Stitch table headers and row items with decimal precision and tabular-nums', () => {
    const html = renderToString(
      <LedgerTable
        transactions={mockTransactions}
        onDelete={vi.fn().mockResolvedValue({ success: true })}
        onRecordExpense={vi.fn()}
      />
    );

    expect(html).toContain('DATE');
    expect(html).toContain('ITEM');
    expect(html).toContain('CATEGORY');
    expect(html).toContain('PROJECT');
    expect(html).toContain('AMOUNT');
    expect(html).toContain('ACTIONS');
    expect(html).toContain('Recent Expenses');

    expect(html).toContain('Noodles');
    expect(html).toContain('Junk Food');
    expect(html).toContain('-₹167.00');

    expect(html).toContain('Cold Coffee');
    expect(html).toContain('Juice');
    expect(html).toContain('-₹40.00');
    expect(html).toContain('tabular-nums');
  });

  it('renders the 4-card KPI strip with metrics when showKpiStrip is true', () => {
    const html = renderToString(
      <LedgerTable
        transactions={mockTransactions}
        onDelete={vi.fn().mockResolvedValue({ success: true })}
        showKpiStrip={true}
      />
    );

    expect(html).toContain('Total Spent');
    expect(html).toContain('Daily Average');
    expect(html).toContain('Top Outlay Category');
    expect(html).toContain('Monthly Budget Cap');
    expect(html).toContain('-₹207.00');
    expect(html).toContain('Noodles');
  });

  it('hides the KPI strip when showKpiStrip is false', () => {
    const html = renderToString(
      <LedgerTable
        transactions={mockTransactions}
        onDelete={vi.fn().mockResolvedValue({ success: true })}
        showKpiStrip={false}
      />
    );

    expect(html).not.toContain('data-purpose="quick-metrics"');
    expect(html).not.toContain('Total Spent');
  });

  it('renders the integrated header search, category, sort, and pagination controls', () => {
    const html = renderToString(
      <LedgerTable
        transactions={mockTransactions}
        onDelete={vi.fn().mockResolvedValue({ success: true })}
        onViewModeChange={vi.fn()}
      />
    ).replace(/<!--.*?-->/g, '');

    expect(html).toContain('data-purpose="expenses-header-controls"');
    expect(html).toContain('table-search-input');
    expect(html).toContain('Search expenses...');
    expect(html).toContain('data-purpose="finances-category-select"');
    expect(html).toContain('data-purpose="finances-sort-select"');
    expect(html).toContain('Sort');
    expect(html).toContain('data-purpose="finances-view-toggle"');
    expect(html).toContain('Showing');
    expect(html).toContain('1–2');
  });

  it('sorts expense rows cleanly by date and amount', () => {
    const byAmountDesc = sortExpenseTransactions(mockTransactions, 'amount_desc');
    expect(byAmountDesc.map((t) => t.id)).toEqual(['tx-1', 'tx-2']);

    const byAmountAsc = sortExpenseTransactions(mockTransactions, 'amount_asc');
    expect(byAmountAsc.map((t) => t.id)).toEqual(['tx-2', 'tx-1']);

    const byDateAsc = sortExpenseTransactions(mockTransactions, 'date_asc');
    expect(byDateAsc.map((t) => t.id)).toEqual(['tx-1', 'tx-2']);

    const byDateDesc = sortExpenseTransactions(mockTransactions, 'date_desc');
    expect(byDateDesc.map((t) => t.id)).toEqual(['tx-2', 'tx-1']);
  });

  it('renders the ContinuousPagination component with navigation controls', () => {
    const html = renderToString(
      <LedgerTable
        transactions={mockTransactions}
        onDelete={vi.fn().mockResolvedValue({ success: true })}
      />
    );

    expect(html).toContain('aria-label="Pagination"');
    expect(html).toContain('aria-label="Previous page"');
    expect(html).toContain('aria-label="Next page"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('data-purpose="finances-page-active"');
  });

  describe('getPaginationPages Logic', () => {
    it('returns all pages when totalPages <= 5', () => {
      expect(getPaginationPages(1, 3)).toEqual([1, 2, 3]);
      expect(getPaginationPages(1, 5)).toEqual([1, 2, 3, 4, 5]);
      expect(getPaginationPages(3, 5)).toEqual([1, 2, 3, 4, 5]);
    });

    it('returns ellipsis at the end when on early pages and totalPages > 5', () => {
      expect(getPaginationPages(1, 8)).toEqual([1, 2, 3, 4, 'ellipsis-end', 8]);
      expect(getPaginationPages(2, 8)).toEqual([1, 2, 3, 4, 'ellipsis-end', 8]);
      expect(getPaginationPages(3, 8)).toEqual([1, 2, 3, 4, 'ellipsis-end', 8]);
    });

    it('returns ellipsis at the start when on late pages and totalPages > 5', () => {
      expect(getPaginationPages(8, 8)).toEqual([1, 'ellipsis-start', 5, 6, 7, 8]);
      expect(getPaginationPages(7, 8)).toEqual([1, 'ellipsis-start', 5, 6, 7, 8]);
      expect(getPaginationPages(6, 8)).toEqual([1, 'ellipsis-start', 5, 6, 7, 8]);
    });

    it('returns double ellipsis when in the middle of a large list', () => {
      expect(getPaginationPages(5, 10)).toEqual([1, 'ellipsis-start', 4, 5, 6, 'ellipsis-end', 10]);
    });
  });

  describe('Finances Toolbar & Chart Toggle Controls', () => {
    const mockAnalytics: FinancialAnalytics = {
      currentDate: '2026-10-19',
      currencySymbol: '₹',
      monthlyAllowance: 5000,
      monthlySpent: 207,
      remainingAllowance: 4793,
      allowanceUsagePercent: 4.14,
      todaySpent: 207,
      safeDailyBudget: 150,
      daysLeftInMonth: 12,
      weekSpent: 207,
      weeklyDays: [],
      categoryBreakdown: [
        { name: 'Junk Food', value: 167, count: 1, percentage: 80.7, color: '#f97316' },
        { name: 'Juice', value: 40, count: 1, percentage: 19.3, color: '#eab308' },
      ],
      projectSpendTotal: 0,
      totalInflow: 5000,
      totalOutflow: 207,
      netCashflow: 4793,
      cashflowComparison: [],
    };

    it('renders the cleaned header without Next.js Code or currency toggle', () => {
      const html = renderToString(
        <FinancesClientView
          initialTransactions={mockTransactions}
          analytics={mockAnalytics}
          categories={[]}
          projects={[]}
        />
      );

      expect(html).not.toContain('Next.js Code');
      expect(html).not.toContain('INR (₹)');
      expect(html).not.toContain('INR');

      expect(html).toContain('font-serif text-page-title');
      expect(html).toContain('Expenses');
      expect(html).toContain('Add expense');
      expect(html).toMatch(/hide charts/i);

      expect(html).toContain('table-search-input');
      expect(html).toContain('Noodles');
    });

    it('renders dynamic content-fit height for table card without fixed min-h-580px', () => {
      const html = renderToString(
        <LedgerTable
          transactions={mockTransactions}
          onDelete={vi.fn().mockResolvedValue({ success: true })}
          onRecordExpense={vi.fn()}
        />
      );

      expect(html).toContain('data-purpose="ledger-table-wrapper"');
      expect(html).not.toContain('min-h-[580px]');
    });

    it('stabilizes table container with min-h-420px height bounding and overflow protection', () => {
      const html = renderToString(
        <LedgerTable
          transactions={mockTransactions}
          onDelete={vi.fn().mockResolvedValue({ success: true })}
          onRecordExpense={vi.fn()}
        />
      );

      expect(html).toContain('min-h-[420px]');
      expect(html).toContain('overflow-hidden');
      expect(html).toContain('overflow-y-hidden');
      expect(html).toContain('id="ledger-table-body"');
    });

    it('renders unified empty state with wallet icon, Add Expense CTA, and no stray min-h-[420px] split', () => {
      const html = renderToString(
        <LedgerTable
          transactions={[]}
          onDelete={vi.fn().mockResolvedValue({ success: true })}
          onRecordExpense={vi.fn()}
          viewMode="table"
          onViewModeChange={vi.fn()}
        />
      );

      expect(html).toContain('data-purpose="ledger-table-empty"');
      expect(html).toContain('No transactions found');
      expect(html).toContain('Record a new expense to start tracking');
      expect(html).toContain('data-purpose="empty-add-expense-btn"');
      expect(html).toContain('Add Expense');
      expect(html).toContain('bg-[#1F5D4A]');
      expect(html).not.toContain('min-h-[420px]');
      expect(html).toContain('id="view-table-btn"');
      expect(html).toContain('id="view-grid-btn"');
      expect(html).toContain('aria-pressed="true"');
    });
  });
});
