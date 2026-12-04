'use client';

import React, { useState, useEffect, useOptimistic, useTransition, useMemo } from 'react';
import type { HabitWithLog, WeeklyHabitStat } from '@/lib/actions/habits';
import {
  toggleHabitLog,
  createHabit,
  deleteHabit,
} from '@/lib/actions/habits';
import { HabitSummaryCards } from './habit-summary-cards';
import { ConsistencyMapCard } from './consistency-map-card';
import { StreakRecordsCard } from './streak-records-card';
import './habits-viewport.css';
import { computeHabitSummary } from '@/lib/habits/derived';
import { Modal } from '@/components/ui/modal';
import { PageTitle } from '@/components/ui/page-title';
import {
  Check,
  Plus,
  Trash2,
  Flame,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { getTodayDate, getTrailingDays } from '@/lib/utils/date';

export interface HabitTrackerClientProps {
  initialHabits: HabitWithLog[];
  initialWeeklyStats: WeeklyHabitStat[];
  initialError?: string | null;
  isSchemaMissing?: boolean;
}

type OptimisticAction =
  | { type: 'toggle'; habitId: string; date: string }
  | { type: 'create'; habit: HabitWithLog }
  | { type: 'delete'; habitId: string };

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function HabitTrackerClient({
  initialHabits,
  initialWeeklyStats,
  initialError,
  isSchemaMissing = false,
}: HabitTrackerClientProps) {
  const todayStr = useMemo(() => getTodayDate(), []);
  const trailingDays = useMemo(() => getTrailingDays(7), []);

  const [habitsState, setHabitsState] = useState<HabitWithLog[]>(initialHabits);

  useEffect(() => {
    setHabitsState(initialHabits);
  }, [initialHabits]);

  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [isAddingOpen, setIsAddingOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError || null);

  const [, startTransition] = useTransition();

  const [optimisticHabits, dispatchOptimistic] = useOptimistic(
    habitsState,
    (state: HabitWithLog[], action: OptimisticAction) => {
      switch (action.type) {
        case 'toggle':
          return state.map((habit) => {
            if (habit.id !== action.habitId) return habit;

            const currentVal = habit.weekly_history[action.date] ?? false;
            const nextVal = !currentVal;

            const nextHistory = {
              ...habit.weekly_history,
              [action.date]: nextVal,
            };

            const isToday = action.date === todayStr;
            const nextCompletedToday = isToday ? nextVal : habit.is_completed_today;

            let newStreak = habit.streak;
            if (isToday) {
              newStreak = nextVal ? habit.streak + 1 : Math.max(0, habit.streak - 1);
            }

            return {
              ...habit,
              is_completed_today: nextCompletedToday,
              streak: newStreak,
              weekly_history: nextHistory,
            };
          });

        case 'create':
          return [...state, action.habit];

        case 'delete':
          return state.filter((h) => h.id !== action.habitId);

        default:
          return state;
      }
    }
  );

  const derivedWeeklyStats: WeeklyHabitStat[] = useMemo(() => {
    const totalHabits = optimisticHabits.length;
    if (totalHabits === 0 && initialWeeklyStats.length > 0) {
      return initialWeeklyStats;
    }
    return trailingDays.map((day) => {
      let completedCount = 0;
      if (totalHabits > 0) {
        for (const habit of optimisticHabits) {
          if (habit.weekly_history?.[day.date]) {
            completedCount++;
          }
        }
      }
      const completionRate =
        totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0;

      return {
        date: day.date,
        dayOfWeek: day.dayLabel,
        completedCount,
        totalHabits,
        completionRate,
        isToday: day.isToday,
      };
    });
  }, [optimisticHabits, trailingDays, initialWeeklyStats]);

  const summary = useMemo(
    () => computeHabitSummary(optimisticHabits, derivedWeeklyStats),
    [optimisticHabits, derivedWeeklyStats]
  );

  const handleToggleHabit = (habitId: string, date: string = todayStr) => {
    startTransition(async () => {
      dispatchOptimistic({ type: 'toggle', habitId, date });

      setHabitsState((prev) =>
        prev.map((h) => {
          if (h.id !== habitId) return h;
          const currentVal = h.weekly_history[date] ?? false;
          const nextVal = !currentVal;
          const nextHistory = { ...h.weekly_history, [date]: nextVal };
          const isToday = date === todayStr;
          return {
            ...h,
            is_completed_today: isToday ? nextVal : h.is_completed_today,
            streak: isToday
              ? nextVal
                ? h.streak + 1
                : Math.max(0, h.streak - 1)
              : h.streak,
            weekly_history: nextHistory,
          };
        })
      );

      const res = await toggleHabitLog(habitId, date);
      if (!res.success && res.error) {
        setErrorMessage(res.error);
      }
    });
  };

  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    const tempId = `temp-${Date.now()}`;
    const newHabit: HabitWithLog = {
      id: tempId,
      user_id: '',
      title,
      description: newDescription.trim() || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_completed_today: false,
      streak: 0,
      weekly_history: {},
    };

    startTransition(async () => {
      dispatchOptimistic({ type: 'create', habit: newHabit });
      setHabitsState((prev) => [...prev, newHabit]);

      const formData = new FormData();
      formData.set('title', title);
      if (newDescription.trim()) {
        formData.set('description', newDescription.trim());
      }

      const res = await createHabit(null, formData);
      setIsSubmitting(false);

      if (res.success && res.data) {
        const saved = res.data;
        setHabitsState((prev) =>
          prev.map((h) => (h.id === tempId ? { ...h, id: saved.id } : h))
        );
        setNewTitle('');
        setNewDescription('');
        setIsAddingOpen(false);
      } else if (!res.success) {
        setErrorMessage(res.error || 'Failed to create habit');
      }
    });
  };

  const handleDeleteHabit = (habitId: string) => {
    if (!window.confirm('Are you sure you want to delete this habit?')) return;

    startTransition(async () => {
      dispatchOptimistic({ type: 'delete', habitId });
      setHabitsState((prev) => prev.filter((h) => h.id !== habitId));

      const res = await deleteHabit(habitId);
      if (!res.success && res.error) {
        setErrorMessage(res.error);
      }
    });
  };

  return (
    <div
      data-purpose="habits-stage"
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
    >
      <div
        data-purpose="habits-viewport-container"
        className="flex w-full flex-col px-4 py-4 sm:px-6 lg:py-4 transition-colors"
      >
        <div
          data-purpose="habits-workspace"
          className="flex flex-col gap-3 min-w-0"
        >
          {/* Page Header Row */}
          <section
            aria-label="Habits page header"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <PageTitle className="!text-[26px] !leading-[32px] lg:!text-[34px] lg:!leading-[42px] !font-bold !tracking-[-0.5px]">
              Habits
            </PageTitle>

            <button
              type="button"
              data-purpose="habits-add-btn"
              onClick={() => setIsAddingOpen(true)}
              className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full bg-primary text-on-primary font-sans text-[12px] leading-4 font-medium hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-opacity cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add habit</span>
            </button>
          </section>

          {/* Schema Missing Alert Banner */}
          {isSchemaMissing && (
            <div className="flex items-start gap-3 rounded-2xl border border-on-tertiary-container/30 bg-tertiary-fixed/50 p-4 font-mono text-label-sm text-on-tertiary-fixed">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-on-tertiary-container"
                aria-hidden="true"
              />
              <div className="flex-1">
                <span className="font-semibold">Demo / Local Schema Mode: </span>
                The habit tracker is running with starter routines. To persist your routines to Supabase cloud, apply the migration in{' '}
                <code className="rounded bg-surface-container-lowest/70 px-1.5 py-0.5 text-[11px]">
                  supabase/migrations/20261015000000_habits_and_logs.sql
                </code>
                .
              </div>
            </div>
          )}

          {/* Error banner */}
          {errorMessage && (
            <div className="flex items-center justify-between rounded-2xl border border-error/30 bg-error-container px-4 py-3 font-mono text-label-sm text-on-error-container">
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="ml-3 font-semibold hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Top 4 KPI Cards with Forest Green Header Bars */}
          <HabitSummaryCards summary={summary} />

          {/* Middle Two-Column Content: Today's Habits (8 cols) + Activity Heatmap (4 cols) */}
          <section
            aria-label="Daily habits and activity heatmap"
            className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch"
          >
            {/* Left Column (8 cols) */}
            <div className="lg:col-span-8 flex">
              {optimisticHabits.length === 0 ? (
                <div
                  data-purpose="habits-empty-surface"
                  className="w-full border rounded-2xl p-4 shadow-sm flex"
                >
                  <div
                    data-purpose="habits-empty-dashed"
                    className="w-full border border-dashed rounded-xl py-8 px-6 flex flex-col items-center justify-center gap-3 text-center"
                  >
                    <div
                      data-purpose="habits-empty-icon-circle"
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-1 items-center">
                      <h2 className="font-sans text-[14px] leading-5 font-medium text-on-surface">
                        No habits configured yet.
                      </h2>
                      <p className="font-sans text-[13px] leading-[18px] text-on-surface-variant max-w-sm text-pretty">
                        Build calm daily consistency for study blocks, reading, movement, or problem sets.
                      </p>
                    </div>
                    <button
                      type="button"
                      data-purpose="habits-add-btn"
                      onClick={() => setIsAddingOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-sans text-[12px] leading-4 font-medium hover:opacity-95 transition-opacity cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add your first habit</span>
                    </button>
                  </div>
                </div>
              ) : (
                <article
                  data-purpose="habits-today-card"
                  className="w-full border rounded-2xl shadow-sm flex flex-col overflow-hidden"
                >
                  <div
                    data-purpose="habits-forest-header"
                    className="px-4 py-3 flex items-center justify-between gap-2 shrink-0"
                  >
                    <div className="flex items-center gap-2">
                      <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
                        Today
                      </h2>
                      <span
                        data-purpose="habits-header-count-pill"
                        className="rounded-full px-2 py-0.5 font-mono text-[11px] leading-4 font-medium tabular-nums"
                        style={LINING_NUMS_STYLE}
                      >
                        {`${summary.completedTodayCount}/${summary.activeCount}`}
                      </span>
                    </div>

                    {summary.todayPercent === 100 && summary.activeCount > 0 && (
                      <span
                        data-purpose="habits-header-badge"
                        className="border rounded-[8px] px-2 py-0.5 font-mono text-[11px] leading-4 font-medium inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        <span>All done</span>
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col gap-3">
                    {optimisticHabits.map((habit) => {
                      const isDoneToday = habit.is_completed_today;

                      return (
                        <article
                          key={habit.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors md:flex-row md:items-center"
                          data-purpose="habit-execution-card"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => handleToggleHabit(habit.id, todayStr)}
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                isDoneToday
                                  ? 'habits-day-dot-done'
                                  : 'habits-day-dot-empty hover:opacity-85'
                              }`}
                              aria-label={`Toggle habit: ${habit.title}`}
                              aria-pressed={isDoneToday}
                              title={isDoneToday ? 'Mark as incomplete' : 'Mark as completed'}
                            >
                              {isDoneToday ? (
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <Check className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>

                            <div className="flex min-w-0 flex-col gap-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`truncate font-sans text-[14px] leading-5 font-medium tracking-tight transition-colors ${
                                    isDoneToday
                                      ? 'text-outline line-through'
                                      : 'text-on-surface'
                                  }`}
                                >
                                  {habit.title}
                                </span>
                                {habit.streak > 0 && (
                                  <span
                                    data-purpose="habit-streak-pill"
                                    className="border rounded-[8px] px-2 py-0.5 inline-flex items-center gap-1 font-mono text-[11px] leading-4 font-medium tabular-nums"
                                    style={LINING_NUMS_STYLE}
                                  >
                                    <Flame className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    <span>{`${habit.streak}d streak`}</span>
                                  </span>
                                )}
                              </div>
                              {habit.description && (
                                <p className="truncate font-sans text-[13px] leading-[18px] text-on-surface-variant">
                                  {habit.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between md:justify-end gap-4 pt-2 md:pt-0 border-t border-outline-variant/20 md:border-t-0">
                            {/* M-S 7-day strip */}
                            <div
                              className="flex items-center gap-1.5"
                              aria-label="7-day completion history"
                            >
                              {trailingDays.map((d) => {
                                const completed = habit.weekly_history?.[d.date] || false;
                                return (
                                  <div key={d.date} className="flex flex-col items-center gap-1">
                                    <span
                                      className={`font-mono text-[10px] ${
                                        d.isToday
                                          ? 'font-semibold text-on-surface'
                                          : 'text-on-surface-variant'
                                      }`}
                                    >
                                      {d.dayLabel.slice(0, 1)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleHabit(habit.id, d.date)}
                                      aria-label={`${habit.title} ${d.dayLabel} (${d.date}): ${
                                        completed ? 'Completed' : 'Missed'
                                      }`}
                                      className={`flex h-6 w-6 items-center justify-center rounded-md font-mono text-[10px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                        completed ? 'habits-day-dot-done' : 'habits-day-dot-empty'
                                      } ${d.isToday ? 'ring-1 ring-primary' : ''}`}
                                      title={`${d.dayLabel} (${d.date}): ${
                                        completed ? 'Completed' : 'Missed'
                                      } • Click to toggle`}
                                    >
                                      {completed ? (
                                        <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                                      ) : (
                                        '·'
                                      )}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleHabit(habit.id, todayStr)}
                                className={`px-3 py-1.5 rounded-full font-mono text-[11px] leading-4 font-medium transition-opacity cursor-pointer flex items-center gap-1 ${
                                  isDoneToday
                                    ? 'habits-day-dot-empty border border-outline-variant/40'
                                    : 'habits-day-dot-done hover:opacity-95'
                                }`}
                              >
                                {isDoneToday ? (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Done today</span>
                                  </>
                                ) : (
                                  <>
                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Log</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteHabit(habit.id)}
                                className="rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-error-container/60 hover:text-error cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                title="Delete habit"
                                aria-label={`Delete habit: ${habit.title}`}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </article>
              )}
            </div>

            {/* Right Column: Activity Heatmap Card (4 cols) */}
            <div className="lg:col-span-4 flex">
              <ConsistencyMapCard habits={optimisticHabits} todayStr={todayStr} />
            </div>
          </section>

          {/* Bottom Full-Width Streaks Card */}
          <StreakRecordsCard habits={optimisticHabits} />

          {/* Add Habit Modal */}
          <Modal
            open={isAddingOpen}
            onClose={() => setIsAddingOpen(false)}
            title="Add New Habit"
            description="Add a daily habit you can check off in one tap."
          >
            <form onSubmit={handleCreateHabit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="habit-title-input"
                  className="block font-sans text-label-sm font-medium text-on-surface-variant"
                >
                  Habit title
                </label>
                <input
                  id="habit-title-input"
                  type="text"
                  required
                  placeholder="e.g. Read 20 Pages, Morning Walk"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-sans text-body-sm text-on-surface placeholder:text-outline focus:border-secondary focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="habit-desc-input"
                  className="block font-sans text-label-sm font-medium text-on-surface-variant"
                >
                  Trigger or note (optional)
                </label>
                <input
                  id="habit-desc-input"
                  type="text"
                  placeholder="e.g. Right after morning coffee"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-sans text-body-sm text-on-surface placeholder:text-outline focus:border-secondary focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingOpen(false)}
                  className="rounded-xl border border-outline-variant px-4 py-2 font-sans text-body-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !newTitle.trim()}
                  className="rounded-full bg-primary px-4 py-2 font-sans text-body-sm font-medium text-on-primary transition-opacity hover:opacity-95 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Add Habit'}
                </button>
              </div>
            </form>
          </Modal>
        </div>
      </div>
    </div>
  );
}
