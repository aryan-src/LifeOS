'use client';

import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Play, Maximize2, Plus } from 'lucide-react';
import type { FocusInsight } from '@/lib/daily-loop/types';
import type { ActiveTimerSnapshot } from './daytime-state';
import { filterIncompleteTodayTasks } from './today-tasks';
import { EmptyState } from '@/components/ui/empty-state';
import { SuggestedPlanCard } from '@/components/planner/suggested-plan-card';

export interface TodayTaskItem {
  id: string;
  title: string;
  is_completed: boolean;
  due_date?: string | null;
  project?: { title: string; slug: string } | null;
}

export interface MorningStateProps {
  tasks: TodayTaskItem[];
  selectedTaskId: string | null;
  deadlines48hCount: number;
  pendingHabitsCount: number;
  focusInsight: FocusInsight;
  activeTimer?: ActiveTimerSnapshot | null;
  onSelectTask: (taskId: string) => void;
  onToggleTask: (taskId: string) => void;
  onStartDay: () => void;
  onOpenFocusView?: () => void;
  onAddTask: () => void;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function MorningState({
  tasks,
  selectedTaskId,
  activeTimer = null,
  onSelectTask,
  onToggleTask,
  onStartDay,
  onOpenFocusView,
  onAddTask,
}: MorningStateProps) {
  const reduceMotion = useReducedMotion();
  const incompleteTasks = filterIncompleteTodayTasks(tasks);
  const topPriorityTask =
    incompleteTasks.find((t) => t.id === selectedTaskId) ||
    incompleteTasks[0] ||
    null;

  const remainingTasks = topPriorityTask
    ? incompleteTasks.filter((t) => t.id !== topPriorityTask.id)
    : incompleteTasks;
  const displayTasks = remainingTasks;
  const isTimerLive =
    activeTimer !== null &&
    (activeTimer.status === 'running' ||
      activeTimer.status === 'paused' ||
      activeTimer.status === 'break');

  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <div className="flex flex-col gap-3">
        {/* Featured Morning Task Panel */}
        <div
          className="shrink-0 rounded-[12px] border p-4 flex flex-col items-start gap-3"
          data-purpose="today-featured-block"
        >
          <p className="font-sans text-[14px] leading-5 font-medium text-on-surface">
            {topPriorityTask ? topPriorityTask.title : 'Set your top priority for today'}
          </p>

          {isTimerLive ? (
            <div className="flex w-full flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2 shrink-0">
                  {activeTimer.status === 'running' && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />
                  )}
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      activeTimer.status === 'paused'
                        ? 'bg-on-tertiary-container'
                        : activeTimer.status === 'break'
                        ? 'bg-secondary/60'
                        : 'bg-primary'
                    }`}
                  />
                </span>
                <span className="font-sans text-body-sm text-on-surface-variant">
                  {activeTimer.status === 'paused'
                    ? 'Paused · '
                    : activeTimer.status === 'break'
                    ? 'Break · '
                    : 'Session in progress · '}
                  <strong
                    className="font-mono font-semibold text-primary"
                    style={LINING_NUMS_STYLE}
                  >
                    {activeTimer.remainingFormatted}
                  </strong>{' '}
                  left
                </span>
              </div>

              <button
                type="button"
                onClick={onOpenFocusView}
                className="inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-3 font-sans text-[12px] font-medium text-on-surface transition-colors hover:bg-background cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open focus view</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={topPriorityTask ? onStartDay : onAddTask}
              data-purpose="today-start-focus-btn"
              className="inline-flex h-8 items-center gap-2 rounded-full px-3 font-sans text-[12px] leading-4 font-medium transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
            >
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>{topPriorityTask ? 'Start my day' : 'Add top priority'}</span>
            </button>
          )}
        </div>

        {/* Task Rows */}
        <SuggestedPlanCard />
        {incompleteTasks.length === 0 ? (
          <EmptyState compact={true} title="All clear for today." />
        ) : displayTasks.length === 0 ? (
          <div className="rounded-[12px] border border-outline-variant bg-background px-4 py-2.5 text-center font-sans text-body-xs dash-text-muted">
            No other tasks scheduled for today.
          </div>
        ) : (
          <div
            className="flex flex-col gap-2"
            data-purpose="today-morning-plan-list"
          >
            <AnimatePresence initial={false}>
              {displayTasks.map((task) => (
                <motion.div
                  key={task.id}
                  initial={false}
                  exit={
                    reduceMotion
                      ? { opacity: 0, transition: { duration: 0 } }
                      : {
                          opacity: 0,
                          height: 0,
                          transition: { duration: 0.25, ease: 'easeOut' },
                        }
                  }
                  data-purpose="today-task-row"
                  className="flex min-h-[44px] items-center gap-3 overflow-hidden rounded-[12px] border px-4 py-2.5 transition-opacity hover:opacity-95"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={`Mark ${task.title} complete`}
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-transparent transition-colors hover:border-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
                  />
                  <button
                    type="button"
                    onClick={() => onSelectTask(task.id)}
                    className="flex-1 min-w-0 text-left font-sans text-[14px] leading-5 font-medium text-on-surface break-words cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 rounded"
                  >
                    {task.title}
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Bottom-right Add Task Pill CTA */}
      <div className="flex shrink-0 items-center justify-end pt-1">
        <button
          type="button"
          onClick={onAddTask}
          data-purpose="today-add-task-btn"
          className="inline-flex items-center justify-center gap-1 rounded-full px-4 py-2 font-sans text-[12px] leading-4 font-medium transition-opacity hover:opacity-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add task</span>
        </button>
      </div>
    </div>
  );
}
