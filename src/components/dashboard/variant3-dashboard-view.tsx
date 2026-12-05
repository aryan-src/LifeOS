'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  initialHabits = [],
  initialProjects = [],
  initialNotes = [],
  initialAssignments = [],
  financialAnalytics = null,
  todayTasks = [],
  dailyLoopData = null,
  forcedTodayMode = null,
}: Variant3DashboardProps) {
  const openSmartInput = useUIStore((s) => s.openSmartInput);

  const fallbackTodayStr = dailyLoopData?.todayDateStr || new Date().toISOString().slice(0, 10);
  const derivedMeta = formatCalendarMetaFromDateString(fallbackTodayStr);
  const resolvedDayName = dayName || derivedMeta.dayName;
  const resolvedDateFormatted = dateFormatted || derivedMeta.dateFormatted;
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
      due_date: t.due_date ?? null,
      project: t.project ? { title: t.project.title, slug: t.project.slug } : null,
    }))
  );
  const [completedToast, setCompletedToast] = useState<{
    taskId: string;
    title: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalTasks(
      (todayTasks || []).map((t) => ({
        id: t.id,
        title: t.title,
        is_completed: Boolean(t.is_completed),
        due_date: t.due_date ?? null,
        project: t.project ? { title: t.project.title, slug: t.project.slug } : null,
      }))
    );
  }, [todayTasks]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showCompletedToast = (taskId: string, title: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setCompletedToast({ taskId, title });
    toastTimerRef.current = setTimeout(() => {
      setCompletedToast(null);
      toastTimerRef.current = null;
    }, 5000);
  };

  const handleToggleTask = async (taskId: string) => {
    const target = localTasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextCompleted = !target.is_completed;

    setLocalTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, is_completed: nextCompleted } : t))
    );

    if (nextCompleted) {
      showCompletedToast(taskId, target.title);
    } else if (completedToast?.taskId === taskId) {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setCompletedToast(null);
    }

    try {
      await toggleTask(taskId, nextCompleted);
    } catch (err) {
      console.error('Failed to toggle task status:', err);
      setLocalTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, is_completed: target.is_completed } : t))
      );
      if (nextCompleted) {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        setCompletedToast(null);
      }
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
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
      data-purpose="dashboard-stage"
    >
      <div
        className="flex w-full flex-col px-4 py-4 sm:px-6 lg:py-4 lg:pb-8 transition-colors"
        data-purpose="dashboard-viewport-container"
      >
        <div
          className="flex flex-col gap-4 min-w-0 pb-0"
          data-purpose="dashboard-workspace"
        >
          {/* 1. Greeting & Real Date Header (dashboard-only: no bottom hairline) */}
          <PageHeader
            data-purpose="dashboard-greeting-header"
            title={`${greetingTime}, ${firstName}`}
            isDashboardGreeting
            subtitle={`${resolvedDayName}, ${resolvedDateFormatted}`}
            align="baseline"
            className="!border-b-0 !pb-0 !mb-0 [&_h1]:!text-[26px] [&_h1]:!leading-[32px] lg:[&_h1]:!text-[34px] lg:[&_h1]:!leading-[42px] [&_h1]:!tracking-[-0.5px]"
          />

          {/* Automatic Client Timezone Sync */}
          <TimezoneSync isTimezoneNull={effectiveDailyLoop.isTimezoneNull} />

          {/* 2. Upper Two-Column Grid: Left (Telemetry + Expenses) & Right (Today Card) */}
          <section
            className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch"
            data-purpose="dashboard-upper-grid"
          >
            {/* Left Column: Life Score + Time Focused, Daily Streak, Expenses */}
            <div className="lg:col-span-4 flex flex-col gap-3 min-w-0">
              <StatsRow
                data={effectiveDailyLoop}
                onOpenSmartInput={openSmartInput}
                hideDevControls={true}
              />
              <div className="flex-1 flex flex-col min-w-0">
                <DashboardExpensesCard
                  financialAnalytics={financialAnalytics}
                  currentMonth={currentMonth}
                  onOpenSmartInput={openSmartInput}
                  className="flex-1"
                />
              </div>
            </div>

            {/* Right Column: Time-Aware Today Card matching Left Column height and expanding smoothly */}
            <div className="lg:col-span-8 flex flex-col min-w-0">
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
                onOpenSmartInput={openSmartInput}
              />
            </div>
          </section>

          {/* 3. Bottom Four Equal-Width, Equal-Height Cards: Habits, Assignments, Projects, Ideas */}
          <section
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch"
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
              onOpenSmartInput={openSmartInput}
            />
          </section>
        </div>
      </div>

      {completedToast && (
        <div
          role="status"
          data-purpose="today-task-completed-toast"
          className="fixed bottom-24 right-6 z-50 flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest/95 px-4 py-2.5 font-sans text-body-sm font-medium text-on-surface shadow-ambient backdrop-blur-xl"
        >
          <span>Task completed</span>
          <button
            type="button"
            onClick={() => {
              const { taskId } = completedToast;
              if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
              setCompletedToast(null);
              void handleToggleTask(taskId);
            }}
            className="rounded-md px-2 py-0.5 font-sans text-[12px] font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
