'use client';

import React, { useState, useEffect } from 'react';
import { useUIStore } from '@/lib/store/use-ui-store';
import { useFocusTimerStore } from '@/lib/store/use-focus-timer-store';
import { toggleHabitLog, type HabitWithLog } from '@/lib/actions/habits';
import type { ProjectWithMetrics } from '@/lib/actions/projects';
import type { NoteWithProject } from '@/lib/actions/notes';
import type { AssignmentWithProject } from '@/lib/actions/assignments';
import type { FinancialAnalytics } from '@/lib/actions/finances';
import { toggleTask, type TaskWithProject } from '@/lib/actions/tasks';
import type { DailyLoopDashboardData } from '@/lib/actions/daily-loop';
import type { TodayMode } from '@/lib/daily-loop/types';
import { StatsRow } from './stats-row/stats-row';
import { StreakMilestonesModal } from './stats-row/streak-milestones-modal';
import { TimezoneSync } from './timezone-sync';
import { TodayCard } from './today-card/today-card';
import type { TodayTaskItem } from './today-card/morning-state';
import type { FinishedTodayItem } from './today-card/evening-state';
import { DashboardExpensesCard } from './dashboard-expenses-card';
import { DashboardHabitsCard } from './dashboard-habits-card';
import { DashboardRightColumn } from './dashboard-right-column';
import { PageHeader } from '@/components/ui/page-title';
import { daysBetweenDateStrings } from '@/lib/daily-loop/business-logic';
import { formatCalendarMetaFromDateString } from '@/lib/daily-loop/dashboard-derived';
import './dashboard-viewport.css';

interface Variant3DashboardProps {
  displayName?: string;
  greetingTime?: string;
  dayName?: string;
  dateFormatted?: string;
  weekNumber?: number;
  initialHabits?: HabitWithLog[];
  initialProjects?: ProjectWithMetrics[];
  initialNotes?: NoteWithProject[];
  initialAssignments?: AssignmentWithProject[];
  financialAnalytics?: FinancialAnalytics | null;
  todayTasks?: TaskWithProject[];
  dailyLoopData?: DailyLoopDashboardData | null;
  forcedTodayMode?: TodayMode | null;
  onOpenMilestones?: () => void;
}

export function Variant3DashboardView({
  displayName = 'Student',
  greetingTime = 'Good morning',
  dayName,
  dateFormatted,
  weekNumber,
  initialHabits = [],
  initialProjects = [],
  initialNotes = [],
  initialAssignments = [],
  financialAnalytics = null,
  todayTasks = [],
  dailyLoopData = null,
  forcedTodayMode = null,
  onOpenMilestones,
}: Variant3DashboardProps) {
  const openQuickCapture = useUIStore((s) => s.openQuickCapture);

  const fallbackTodayStr = dailyLoopData?.todayDateStr || new Date().toISOString().slice(0, 10);
  const derivedMeta = formatCalendarMetaFromDateString(fallbackTodayStr);
  const resolvedDayName = dayName || derivedMeta.dayName;
  const resolvedDateFormatted = dateFormatted || derivedMeta.dateFormatted;
  const resolvedWeekNumber = weekNumber ?? derivedMeta.weekNumber;
  const currentMonth = resolvedDateFormatted.split(' ')[1] || derivedMeta.monthShort;

  const defaultDailyLoopData: DailyLoopDashboardData = {
    lifeScore: { total: 0, habitsScore: 0, focusScore: 0, tasksScore: 0, financeScore: 15, deltaVsYesterday: 0 },
    streakState: {
      currentStreak: 0,
      bestStreak: 0,
      freezesEarnedTotal: 0,
      freezesUsedTotal: 0,
      freezesLeft: 0,
      isTodayQualified: false,
      nextMilestone: 7,
      streakPreview: { current: 0, next: 1, isPreviewActive: false },
      checklist: {
        hasFocusSession: false,
        hasHabitCompleted: false,
        hasExpenseLogged: false,
        completedCount: 0,
        totalRequired: 2,
        isQualified: false,
      },
      history: [],
    },
    timeFocused: {
      minutes: 0,
      goalMinutes: 240,
      formattedTime: '0m',
      formattedGoal: '4h goal',
      percent: 0,
    },
    pocketLedger: {
      spentAmount: 0,
      monthlyAllowance: 0,
      remainingAllowance: 0,
      allowancePercent: 0,
      currentMonth,
    },
    weekStrip: [
      { dayLabel: 'M', date: 'fallback-0', isToday: false, isPast: true, isFuture: false, isQualified: false, isFrozen: false },
      { dayLabel: 'T', date: 'fallback-1', isToday: true, isPast: false, isFuture: false, isQualified: false, isFrozen: false },
      { dayLabel: 'W', date: 'fallback-2', isToday: false, isPast: false, isFuture: true, isQualified: false, isFrozen: false },
      { dayLabel: 'T', date: 'fallback-3', isToday: false, isPast: false, isFuture: true, isQualified: false, isFrozen: false },
      { dayLabel: 'F', date: 'fallback-4', isToday: false, isPast: false, isFuture: true, isQualified: false, isFrozen: false },
      { dayLabel: 'S', date: 'fallback-5', isToday: false, isPast: false, isFuture: true, isQualified: false, isFrozen: false },
      { dayLabel: 'S', date: 'fallback-6', isToday: false, isPast: false, isFuture: true, isQualified: false, isFrozen: false },
    ],
    userTimezone: 'UTC',
    isTimezoneNull: false,
    todayDateStr: fallbackTodayStr,
    todayMode: 'daytime',
    todayCheckIn: null,
    focusInsight: {
      peakHour: null,
      formattedPeakTime: null,
      totalSessions: 0,
      totalMinutes: 0,
      daysTracked: 0,
      hasEnoughData: false,
      insightText: null,
    },
    todayExpenseAmount: 0,
  };

  const [isMilestonesOpen, setIsMilestonesOpen] = useState(false);

  const effectiveDailyLoop = dailyLoopData || defaultDailyLoopData;

  const setTimerTimezone = useFocusTimerStore((s) => s.setUserTimezone);

  useEffect(() => {
    setTimerTimezone(effectiveDailyLoop.userTimezone);
  }, [effectiveDailyLoop.userTimezone, setTimerTimezone]);

  // Habits Matrix state
  const [localHabits, setLocalHabits] = useState(initialHabits);

  useEffect(() => {
    setLocalHabits(initialHabits);
  }, [initialHabits]);

  const handleToggleHabitDay = async (habitId: string, dateStr: string, isFuture: boolean) => {
    if (isFuture || !dateStr || dateStr.startsWith('fallback-')) return;
    const todayDateStr = effectiveDailyLoop.weekStrip.find((d) => d.isToday)?.date;

    setLocalHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const isToday = dateStr === todayDateStr;
        const currentDone = isToday
          ? h.is_completed_today
          : !!h.weekly_history?.[dateStr];
        const nextDone = !currentDone;

        return {
          ...h,
          is_completed_today: isToday ? nextDone : h.is_completed_today,
          weekly_history: {
            ...(h.weekly_history || {}),
            [dateStr]: nextDone,
          },
          streak: isToday
            ? nextDone
              ? (h.streak || 0) + 1
              : Math.max(0, (h.streak || 1) - 1)
            : h.streak,
        };
      })
    );

    try {
      await toggleHabitLog(habitId, dateStr);
    } catch (err) {
      console.error('Failed to toggle habit log:', err);
    }
  };

  // Today Tasks for Today Card
  const [localTasks, setLocalTasks] = useState<TodayTaskItem[]>(() =>
    (todayTasks || []).map((t) => ({
      id: t.id,
      title: t.title,
      is_completed: Boolean(t.is_completed),
    }))
  );

  useEffect(() => {
    setLocalTasks(
      (todayTasks || []).map((t) => ({
        id: t.id,
        title: t.title,
        is_completed: Boolean(t.is_completed),
      }))
    );
  }, [todayTasks]);

  const handleToggleTask = async (taskId: string) => {
    const target = localTasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextCompleted = !target.is_completed;

    setLocalTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, is_completed: nextCompleted } : t))
    );

    try {
      await toggleTask(taskId, nextCompleted);
    } catch (err) {
      console.error('Failed to toggle task status:', err);
      setLocalTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, is_completed: target.is_completed } : t))
      );
    }
  };

  const pendingAssignments = (initialAssignments || []).filter(
    (a) => a.status !== 'graded' && a.status !== 'submitted'
  );

  const deadlines48hCount = pendingAssignments.filter((a) => {
    if (!a.due_date) return false;
    const dueDay = a.due_date.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDay)) return false;
    const diffDays = daysBetweenDateStrings(effectiveDailyLoop.todayDateStr, dueDay);
    return diffDays >= 0 && diffDays <= 2;
  }).length;

  const pendingHabitsCount = localHabits.filter((h) => !h.is_completed_today).length;

  const finishedTodayItems: FinishedTodayItem[] = [
    ...localTasks
      .filter((t) => t.is_completed)
      .map((t) => ({ id: `task-${t.id}`, title: t.title, meta: 'Task' })),
    ...localHabits
      .filter((h) => h.is_completed_today)
      .map((h) => ({ id: `habit-${h.id}`, title: h.title, meta: 'Habit' })),
    ...(effectiveDailyLoop.timeFocused.minutes > 0
      ? [
          {
            id: 'focus-today',
            title: 'Focus session',
            meta: effectiveDailyLoop.timeFocused.formattedTime,
          },
        ]
      : []),
    ...(effectiveDailyLoop.todayExpenseAmount > 0
      ? [
          {
            id: 'expense-today',
            title: 'Logged daily expenses',
            meta: `₹${Math.round(effectiveDailyLoop.todayExpenseAmount).toLocaleString('en-IN')}`,
          },
        ]
      : []),
  ];

  const firstName = displayName.split(' ')[0] || 'Student';

  return (
    <div
      className="mx-auto flex flex-1 min-h-0 w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
      data-purpose="dashboard-stage"
    >
      <div
        className="flex w-full flex-1 min-h-0 flex-col p-3 md:p-4 lg:px-6 lg:py-[clamp(6px,1.1dvh,12px)] transition-colors"
        data-purpose="dashboard-viewport-container"
      >
        <div
          className="flex flex-1 min-h-0 flex-col gap-2.5 lg:gap-[clamp(6px,1.05dvh,12px)] min-w-0 pb-0"
          data-purpose="dashboard-workspace"
        >
          {/* 1. Greeting & Real Date Header (dashboard-only: no bottom hairline) */}
          <PageHeader
            title={`${greetingTime}, ${firstName}`}
            isDashboardGreeting
            subtitle={`${resolvedDayName}, ${resolvedDateFormatted}`}
            align="baseline"
            className="!border-b-0 !pb-0 !mb-0 [&_h1]:text-[clamp(1.875rem,1.3vw+1.25rem,2.75rem)] [&_h1]:leading-[1.06]"
          />

          {/* Automatic Client Timezone Sync */}
          <TimezoneSync isTimezoneNull={effectiveDailyLoop.isTimezoneNull} />

          {/* 2. Upper Two-Column Grid: Left (Telemetry + Expenses) & Right (Stretched Today Card) */}
          <section
            className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] gap-2.5 lg:gap-[clamp(10px,0.8vw,12px)] items-stretch lg:flex-1 min-h-0"
            data-purpose="dashboard-upper-grid"
          >
            {/* Left Column: Life Score + Time Focused, Daily Streak, Expenses */}
            <div className="lg:col-span-4 flex flex-col gap-2 lg:gap-[clamp(8px,0.9dvh,10px)] min-h-0 min-w-0">
              <StatsRow
                data={effectiveDailyLoop}
                onOpenQuickCapture={openQuickCapture}
                onOpenMilestones={onOpenMilestones ?? (() => setIsMilestonesOpen(true))}
                hideDevControls={true}
              />
              <div className="flex-1 flex flex-col min-h-0 min-w-0">
                <DashboardExpensesCard
                  financialAnalytics={financialAnalytics}
                  currentMonth={currentMonth}
                  onOpenQuickCapture={openQuickCapture}
                  pocketLedger={effectiveDailyLoop.pocketLedger}
                  todayDateStr={effectiveDailyLoop.todayDateStr}
                  className="flex-1 min-h-0"
                />
              </div>
            </div>

            {/* Right Column: Time-Aware Today Card stretching to match Left Column bottom */}
            <div className="lg:col-span-8 flex flex-col min-h-0 min-w-0">
              <TodayCard
                initialMode={effectiveDailyLoop.todayMode}
                userTimezone={effectiveDailyLoop.userTimezone}
                forcedMode={forcedTodayMode}
                tasks={localTasks}
                deadlines48hCount={deadlines48hCount}
                pendingHabitsCount={pendingHabitsCount}
                streakState={effectiveDailyLoop.streakState}
                focusInsight={effectiveDailyLoop.focusInsight}
                initialCheckIn={effectiveDailyLoop.todayCheckIn}
                finishedTodayItems={finishedTodayItems}
                onToggleTask={handleToggleTask}
                onOpenQuickCapture={openQuickCapture}
              />
            </div>
          </section>

          {/* 3. Bottom Four Equal-Width, Equal-Height Cards: Habits, Assignments, Projects, Ideas */}
          <section
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 lg:gap-[clamp(10px,0.9vw,12px)] items-stretch min-h-0 shrink-0 lg:h-[clamp(170px,calc(43dvh-140px),252px)]"
            data-purpose="dashboard-bottom-band"
          >
            <DashboardHabitsCard
              habits={localHabits}
              weekStrip={effectiveDailyLoop.weekStrip}
              onToggleHabitDay={handleToggleHabitDay}
            />
            <DashboardRightColumn
              assignments={initialAssignments}
              projects={initialProjects}
              notes={initialNotes}
              onOpenQuickCapture={openQuickCapture}
            />
          </section>
        </div>
      </div>

      <StreakMilestonesModal
        open={isMilestonesOpen}
        onClose={() => setIsMilestonesOpen(false)}
        streakState={effectiveDailyLoop.streakState}
      />
    </div>
  );
}
