import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ExpensesSummaryRow } from '../../src/components/finances/expenses-summary-row';
import { ExpensesPaceChart } from '../../src/components/finances/expenses-pace-chart';
import { FinancesClientView } from '../../src/components/finances/finances-client-view';
import { computeExpensesSummary } from '../../src/lib/finances/derived';
import type { FinancialAnalytics, TransactionWithRelations } from '../../src/lib/actions/finances';

describe('Stitch Expenses Summary & Pace Chart', () => {
  const weeklyDays = [
    { dayLabel: 'Thu', spent: 35, date: '2026-11-11', isToday: false },
    { dayLabel: 'Fri', spent: 62, date: '2026-11-12', isToday: false },
    { dayLabel: 'Sat', spent: 42, date: '2026-11-13', isToday: false },
    { dayLabel: 'Sun', spent: 28, date: '2026-11-14', isToday: false },
    { dayLabel: 'Mon', spent: 45, date: '2026-11-15', isToday: false },
    { dayLabel: 'Tue', spent: 30, date: '2026-11-16', isToday: false },
    { dayLabel: 'Wed', spent: 40, date: '2026-11-17', isToday: true },
  ];

  const summary = computeExpensesSummary({
    totalSpent: 1840,
    monthlyLimit: 2500,
    currentDate: '2026-11-17',
    weeklyDays,
  });

  it('renders ExpensesSummaryRow as Monthly Summary card with forest header, SPENT, LEFT, DAILY LIMIT, and 75% notch', () => {
    const html = renderToString(
      <ExpensesSummaryRow summary={summary} currencySymbol="₹" />
    ).replace(/<!--.*?-->/g, '');

    expect(html).toContain('data-purpose="expenses-forest-header"');
    expect(html).toContain('Monthly Summary');
    expect(html).toContain('SPENT');
    expect(html).toContain('73.6% used');
    expect(html).toContain('/ ₹2,500.00');
    expect(html).toContain('LEFT');
    expect(html).toContain('14 days left');
    expect(html).toContain('DAILY LIMIT');
    expect(html).toContain('Good');
    expect(html).toContain('₹47');
    expect(html).toContain('left:75%');
    expect(html).toContain('>75%<');
    expect(html).not.toContain('75% LIMIT');
    expect(html).not.toContain('fin-badge-teal');
    expect(html).not.toContain('#f59e0b');
    expect(html).not.toContain('italic');
  });

  it('applies tabular-nums monospace precision to Monthly Summary metrics', () => {
    const overviewSummary = computeExpensesSummary({
      totalSpent: 566,
      monthlyLimit: 15000,
      currentDate: '2026-11-30',
      daysLeftOverride: 1,
      weeklyDays,
    });

    const html = renderToString(
      <ExpensesSummaryRow summary={overviewSummary} currencySymbol="₹" />
    ).replace(/<!--.*?-->/g, '');

    expect(html).toContain('₹566.00');
    expect(html).toContain('/ ₹15,000.00');
    expect(html).toContain('3.8% used');
    expect(html).toContain('1 day left');
    expect(html).toContain('₹14,434.00');
    expect(html).toContain('₹14,434');
    expect(html).toContain('/ day');
    expect(html).toContain('font-variant-numeric:tabular-nums');
  });

  it('renders ExpensesPaceChart with Last 7 days header, Daily avg, This Week total, week delta, and calm empty state', () => {
    const html = renderToString(
      <ExpensesPaceChart
        weeklyDays={weeklyDays}
        safeDailyPace={summary.safeDailyPace}
        paceStatusText={summary.paceStatusText}
        currencySymbol="₹"
        previousWeekTotal={320}
      />
    ).replace(/<!--.*?-->/g, '');

    expect(html).toContain('Last 7 days');
    expect(html).toContain('Daily spending');
    expect(html).toContain('Daily avg: ₹40');
    expect(html).toContain('data-purpose="finances-limit-line"');
    expect(html).toContain('aria-label="₹47 daily limit"');
    expect(html).not.toContain('>₹47 daily limit<');
    expect(html).toContain('Today');
    expect(html).toContain('This Week:');
    expect(html).toContain('₹282');
    expect(html).toContain('vs last week');

    const emptyHtml = renderToString(
      <ExpensesPaceChart
        weeklyDays={[]}
        safeDailyPace={0}
        paceStatusText="0 of 7 days below pace"
        currencySymbol="₹"
      />
    );
    expect(emptyHtml).toContain('No 7-day spending history yet');
  });

  it('renders FinancesClientView 3-column 3/5/4 forest-header bento row, pill controls, settings link, and Recent Expenses section', () => {
    const mockTransactions: TransactionWithRelations[] = [
      {
        id: 'tx-1',
        user_id: 'user-1',
        project_id: null,
        category_id: 'cat-1',
        amount: -1850,
        type: 'expense',
        description: 'Campus Bookstore',
        date: '2026-11-24',
        payee_or_source: 'UPI (GPay)',
        created_at: '2026-11-24T10:00:00Z',
        category: { id: 'cat-1', name: 'Academic & Tech', color: '#0d6a5c' },
        project: null,
      },
    ];

    const analytics: FinancialAnalytics = {
      currentDate: '2026-11-24',
      currencySymbol: '₹',
      monthlyAllowance: 20000,
      monthlySpent: 1850,
      remainingAllowance: 18150,
      allowanceUsagePercent: 9,
      todaySpent: 1850,
      safeDailyBudget: 2592,
      daysLeftInMonth: 7,
      weekSpent: 1850,
      weeklyDays,
      categoryBreakdown: [
        { name: 'Academic & Tech', value: 1850, count: 1, percentage: 100, color: '#0d6a5c' },
      ],
      projectSpendTotal: 0,
      totalInflow: 20000,
      totalOutflow: 1850,
      netCashflow: 18150,
      cashflowComparison: [],
    };

    const html = renderToString(
      <FinancesClientView
        initialTransactions={mockTransactions}
        analytics={analytics}
        categories={[{ id: 'cat-1', user_id: 'user-1', name: 'Academic & Tech', type: 'expense', color: '#0d6a5c', monthly_budget: null, created_at: '2026-11-01T00:00:00Z' }]}
        projects={[]}
      />
    ).replace(/<!--.*?-->/g, '');

    expect(html).toContain('lg:col-span-3');
    expect(html).toContain('lg:col-span-5');
    expect(html).toContain('lg:col-span-4');
    expect(html).toContain('November 2026');
    expect(html).toContain('href="/settings"');
    expect(html).toContain('aria-label="Budget settings"');
    expect(html).toContain('Monthly Summary');
    expect(html).toContain('Last 7 days');
    expect(html).toContain('Categories');
    expect(html).toContain('Recent Expenses');
    expect(html).toContain('data-purpose="expenses-header-controls"');
    expect(html).toContain('All Categories');
    expect(html).toContain('data-purpose="finances-sort-select"');
    expect(html).toContain('Nov 24, 2026');
    expect(html).toContain('Campus Bookstore');
    expect(html).toContain('UPI (GPay)');
    expect(html).toContain('data-purpose="finances-primary-btn"');
    expect(html).not.toMatch(/<header[^>]*data-purpose="workspace-header"/);
  });
});
