import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { computeFinancialAnalytics } from '@/lib/finances/compute';
import type { TransactionWithRelations } from '@/lib/actions/finances';
import { DashboardExpensesCard } from '@/components/dashboard/dashboard-expenses-card';
import { DaytimeState } from '@/components/dashboard/today-card/daytime-state';
import { MorningState } from '@/components/dashboard/today-card/morning-state';
import { Variant3DashboardView } from '@/components/dashboard/variant3-dashboard-view';
import DashboardLoading from '@/app/(app)/dashboard/loading';

function makeTx(
  id: string,
  amount: number,
  date: string,
  categoryName: string,
  color = '#3E8E7E'
): TransactionWithRelations {
  return {
    id,
    user_id: 'user-1',
    project_id: null,
    category_id: `cat-${categoryName.toLowerCase().replace(/\s+/g, '-')}`,
    amount: -Math.abs(amount),
    type: 'expense',
    description: `${categoryName} item`,
    date,
    payee_or_source: null,
    created_at: `${date}T10:00:00Z`,
    category: {
      id: `cat-${categoryName.toLowerCase().replace(/\s+/g, '-')}`,
      name: categoryName,
      color,
    },
    project: null,
  };
}

describe('Dashboard Expenses Card & Monthly Category Breakdown', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('(a) expenses only in the previous month gives total 0 and an empty category list', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));

    const txs: TransactionWithRelations[] = [
      makeTx('tx-1', 273, '2026-11-28', 'Groceries'),
      makeTx('tx-2', 222, '2026-11-25', 'Junk Food'),
      makeTx('tx-3', 51, '2026-11-20', 'Commute'),
    ];

    const analytics = computeFinancialAnalytics(txs, 15000, '₹');

    expect(analytics.monthlySpent).toBe(0);
    expect(analytics.monthlyCategoryBreakdown).toEqual([]);
    // All-time categoryBreakdown remains intact for Finances page consumers
    expect(analytics.categoryBreakdown.length).toBe(3);

    const html = renderToString(
      <DashboardExpensesCard
        financialAnalytics={analytics}
        currentMonth="Dec"
        onOpenQuickCapture={() => {}}
      />
    ).replace(/<!--.*?-->/g, '');

    expect(html).toContain('No expenses recorded this month');
    expect(html).not.toContain('Groceries');
    expect(html).not.toContain('Junk Food');
    expect(html).not.toContain('Commute');
    expect(html).not.toContain('₹273');
  });

  it('(b) expenses in the current month give a total equal to the sum of the rows with full names', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-02T10:00:00Z'));

    // Mix current month (Dec) and previous month (Nov) to ensure prior months don't leak into Dec totals
    const txs: TransactionWithRelations[] = [
      makeTx('tx-dec-1', 273, '2026-12-01', 'Groceries'),
      makeTx('tx-dec-2', 222, '2026-12-02', 'Junk Food'),
      makeTx('tx-dec-3', 51, '2026-12-01', 'Commute'),
      makeTx('tx-nov-old', 999, '2026-11-29', 'Groceries'),
    ];

    const analytics = computeFinancialAnalytics(txs, 15000, '₹');

    expect(analytics.monthlySpent).toBe(546);
    expect(analytics.monthlyCategoryBreakdown).toHaveLength(3);
    const sumOfMonthlyCategories = (analytics.monthlyCategoryBreakdown ?? []).reduce(
      (sum, c) => sum + c.value,
      0
    );
    expect(sumOfMonthlyCategories).toBe(analytics.monthlySpent);

    const html = renderToString(
      <DashboardExpensesCard
        financialAnalytics={analytics}
        currentMonth="Dec"
        onOpenQuickCapture={() => {}}
        pocketLedger={{
          spentAmount: 546,
          monthlyAllowance: 15000,
          remainingAllowance: 14454,
          allowancePercent: 4,
          currentMonth: 'Dec',
        }}
        todayDateStr="2026-12-02"
      />
    ).replace(/<!--.*?-->/g, '');

    // Header displays the monthly total beside the "+" button; donut center stays empty
    expect(html).toMatch(
      /<h2[^>]*>Expenses<\/h2>[\s\S]*?data-purpose="expenses-header-total"[^>]*>₹546<[\s\S]*?aria-label="Log quick expense"/
    );
    expect(html).not.toContain('data-purpose="expenses-ring-total"');
    expect(html).toContain('aria-label="Log quick expense"');

    // Full category names rendered without truncation class
    expect(html).toContain('Groceries');
    expect(html).toContain('Junk Food');
    expect(html).toContain('Commute');
    expect(html).not.toMatch(/truncate[^>]*>(Groceries|Junk Food|Commute)/);
    expect(html).toContain('₹273');
    expect(html).toContain('₹222');
    expect(html).toContain('₹51');

    // Embedded Pocket money inside Expenses card
    expect(html).toContain('Pocket money');
    expect(html).toContain('left of ₹');
    expect(html).toContain('15,000');
  });

  it('(c) more than 3 categories in the current month combine remaining categories into Other and still add up', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-05T10:00:00Z'));

    const txs: TransactionWithRelations[] = [
      makeTx('tx-1', 400, '2026-12-01', 'Groceries'),
      makeTx('tx-2', 300, '2026-12-02', 'Junk Food'),
      makeTx('tx-3', 150, '2026-12-03', 'Commute'),
      makeTx('tx-4', 100, '2026-12-04', 'Stationary'),
      makeTx('tx-5', 50, '2026-12-05', 'Juice'),
    ];

    const analytics = computeFinancialAnalytics(txs, 15000, '₹');
    expect(analytics.monthlySpent).toBe(1000);
    expect(analytics.monthlyCategoryBreakdown).toHaveLength(5);

    const html = renderToString(
      <DashboardExpensesCard
        financialAnalytics={analytics}
        currentMonth="Dec"
        onOpenQuickCapture={() => {}}
      />
    ).replace(/<!--.*?-->/g, '');

    // Top 2 categories + combined Other (150 + 100 + 50 = 300), totaling ₹1,000
    expect(html).toContain('Groceries');
    expect(html).toContain('₹400');
    expect(html).toContain('Junk Food');
    expect(html).toContain('₹300');
    expect(html).toContain('Other');
    expect(html).not.toContain('Commute');
    expect(html).not.toContain('Stationary');
    expect(html).not.toContain('Juice');
    expect(html).toMatch(/data-purpose="expenses-header-total"[^>]*>₹1,000</);
    expect(html).not.toContain('data-purpose="expenses-ring-total"');
  });

  it('TodayCard DaytimeState and MorningState exclude the featured task from the list below it', () => {
    const tasks = [
      { id: 't-1', title: 'Review course syllabus and exam schedule', is_completed: false },
      { id: 't-2', title: 'Discovery & Wireframes', is_completed: false },
      { id: 't-3', title: 'Set up monthly allowance and budget targets', is_completed: false },
      { id: 't-4', title: 'Try quick capture with ⌘K', is_completed: false },
    ];

    const baseChecklist = {
      hasFocusSession: false,
      hasHabitCompleted: false,
      hasExpenseLogged: false,
      completedCount: 0,
      totalRequired: 2,
      isQualified: false,
    };

    const baseInsight = {
      peakHour: null,
      formattedPeakTime: null,
      totalSessions: 0,
      totalMinutes: 0,
      daysTracked: 0,
      hasEnoughData: false,
      insightText: null,
    };

    const daytimeHtml = renderToString(
      <DaytimeState
        tasks={tasks}
        selectedTaskId="t-1"
        checklist={baseChecklist}
        focusInsight={baseInsight}
        onSelectTask={() => {}}
        onToggleTask={() => {}}
      />
    );

    // Featured task appears exactly once (in Top Priority block), not repeated in Focus Queue
    expect(daytimeHtml.match(/Review course syllabus and exam schedule</g)).toHaveLength(1);
    expect(daytimeHtml).toContain('Discovery &amp; Wireframes');
    expect(daytimeHtml).toContain('Set up monthly allowance and budget targets');
    expect(daytimeHtml).toContain('Try quick capture with ⌘K');

    const morningHtml = renderToString(
      <MorningState
        tasks={tasks}
        selectedTaskId="t-1"
        deadlines48hCount={0}
        pendingHabitsCount={0}
        focusInsight={baseInsight}
        onSelectTask={() => {}}
        onToggleTask={() => {}}
        onStartDay={() => {}}
        onAddTask={() => {}}
      />
    );

    expect(morningHtml.match(/Review course syllabus and exam schedule</g)).toHaveLength(1);
    expect(morningHtml).toContain('Discovery &amp; Wireframes');
  });

  it('uses consistent Geist semibold card headings, no italics, and responsive mobile collapse for bottom cards and loading skeleton', () => {
    const dashboardHtml = renderToString(
      <Variant3DashboardView
        displayName="Aryan"
        greetingTime="Good afternoon"
        dayName="Tuesday"
        dateFormatted="1 Dec"
        initialHabits={[]}
        initialProjects={[]}
        initialNotes={[]}
        initialAssignments={[]}
        financialAnalytics={null}
        todayTasks={[]}
      />
    );

    const cardHeadings = [
      'Life Score',
      'Time Focused',
      'Daily Streak',
      'Expenses',
      'Today',
      'Habits',
      'Assignments',
      'Projects',
      'Ideas',
    ];

    for (const heading of cardHeadings) {
      expect(dashboardHtml).toMatch(
        new RegExp(`<h2[^>]*font-sans[^>]*text-title-md[^>]*font-semibold[^>]*>(?:<a[^>]*>)?${heading}(?:<\\/a>)?<\\/h2>`)
      );
    }

    expect(dashboardHtml).not.toContain('italic');
    // Bottom band collapses 4 cols (lg) -> 2 cols (sm) -> 1 col (mobile)
    expect(dashboardHtml).toContain('grid-cols-1 sm:grid-cols-2 lg:grid-cols-4');

    const loadingHtml = renderToString(<DashboardLoading />);
    expect(loadingHtml).not.toContain('italic');
    expect(loadingHtml).toContain('grid-cols-1 lg:grid-cols-12');
    expect(loadingHtml).toContain('grid-cols-1 sm:grid-cols-2 lg:grid-cols-4');
  });

  it('hides dev controls and keeps internal card scroll + compact desktop single-viewport classes', () => {
    const analytics = computeFinancialAnalytics(
      [
        makeTx('tx-1', 273, '2026-12-01', 'Groceries'),
        makeTx('tx-2', 222, '2026-12-02', 'Junk Food'),
      ],
      15000,
      '₹'
    );

    const tasks = [
      { id: 't-1', user_id: 'u-1', project_id: null, title: 'Featured task', description: null, is_completed: false, in_progress: false, priority: 3, due_date: null, sort_order: 0, completed_at: null, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z' },
      { id: 't-2', user_id: 'u-1', project_id: null, title: 'Queued task A', description: null, is_completed: false, in_progress: false, priority: 2, due_date: null, sort_order: 1, completed_at: null, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z' },
    ];

    const projects = [
      {
        id: 'p-1',
        user_id: 'u-1',
        title: 'Semester Academics',
        slug: 'semester-academics',
        description: null,
        status: 'active' as const,
        start_date: null,
        target_date: null,
        priority: 1,
        budget: 0,
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-01T00:00:00Z',
        total_tasks: 4,
        completed_tasks: 1,
        completion_percentage: 25,
        total_spend: 0,
      },
    ];

    const populatedHtml = renderToString(
      <Variant3DashboardView
        displayName="Aryan"
        greetingTime="Good afternoon"
        dayName="Tuesday"
        dateFormatted="1 Dec"
        initialHabits={[]}
        initialProjects={projects}
        initialNotes={[]}
        initialAssignments={[]}
        financialAnalytics={analytics}
        todayTasks={tasks}
        forcedTodayMode="daytime"
      />
    );

    // Change 1: Dev controls never render on dashboard
    expect(populatedHtml).not.toContain('Dev Mock:');
    expect(populatedHtml).not.toContain('>Today:</span>');

    // Change 2: Upper grid constrains row height to fill remaining space cleanly; lists scroll inside cards
    expect(populatedHtml).toContain('lg:grid-rows-[minmax(0,1fr)]');
    expect(populatedHtml).toContain('data-purpose="today-focus-queue-list"');
    expect(populatedHtml).toContain('data-purpose="expenses-category-list"');
    expect(populatedHtml).toContain('data-purpose="bottom-inset-panel"');
    expect(populatedHtml).toContain('overflow-y-auto');

    // Daily Streak compact single top row places badge pill + milestones alongside title & day count
    expect(populatedHtml).toContain('Milestones');

    // Expenses compact empty state removes oversized dashed container
    const emptyExpensesHtml = renderToString(
      <DashboardExpensesCard
        financialAnalytics={computeFinancialAnalytics([], 15000, '₹')}
        currentMonth="Dec"
        onOpenQuickCapture={() => {}}
      />
    );
    expect(emptyExpensesHtml).toContain('data-purpose="expenses-empty-state"');
    expect(emptyExpensesHtml).toContain('No expenses recorded this month');
    expect(emptyExpensesHtml).toContain('Log first expense');
    expect(emptyExpensesHtml).not.toContain('border-dashed');
  });
});
