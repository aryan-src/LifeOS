'use client';

import React from 'react';
import { Check, Play, Maximize2 } from 'lucide-react';
import type { FocusInsight } from '@/lib/daily-loop/types';
import type { ActiveTimerSnapshot } from './daytime-state';
import { EmptyState } from '@/components/ui/empty-state';

export interface TodayTaskItem {
  id: string;
  title: string;
  is_completed: boolean;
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
  const incompleteTasks = tasks.filter((t) => !t.is_completed);
  const topPriorityTask =
    tasks.find((t) => t.id === selectedTaskId && !t.is_completed) ||
    incompleteTasks[0] ||
    null;

  const remainingTasks = topPriorityTask
    ? tasks.filter((t) => t.id !== topPriorityTask.id)
    : tasks;
  const displayTasks = remainingTasks;
  const isTimerLive =
    activeTimer !== null &&
    (activeTimer.status === 'running' ||
      activeTimer.status === 'paused' ||
      activeTimer.status === 'break');

  return (
    <div className="flex flex-col gap-4">
      {/* Featured Morning Task Panel */}
      <div
        className="shrink-0 rounded-xl border border-outline-variant bg-surface-container px-4 py-[17px]"
        data-purpose="today-featured-block"
      >
        <p className="mb-3 font-sans text-[14.5px] font-semibold leading-snug tracking-tight text-on-surface">
          {topPriorityTask ? topPriorityTask.title : 'Set your top priority for today'}
        </p>

        {isTimerLive ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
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
              className="inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 font-sans text-[12px] font-medium text-on-surface transition-colors hover:bg-background cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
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
            className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-primary px-3.5 font-sans text-[12px] font-medium text-on-primary transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>{topPriorityTask ? 'Start my day' : 'Add top priority'}</span>
          </button>
        )}
      </div>

      {/* Task Rows */}
      {tasks.length === 0 ? (
        <EmptyState compact={true} title="No tasks scheduled for today yet." />
      ) : displayTasks.length === 0 ? (
        <div className="rounded-xl border border-outline-variant bg-background px-4 py-2.5 text-center font-sans text-body-xs text-outline">
          No other tasks scheduled for today.
        </div>
      ) : (
        <div
          className="flex flex-col gap-[11px]"
          data-purpose="today-morning-plan-list"
        >
          {displayTasks.map((task) => (
            <div
              key={task.id}
              onClick={() => onSelectTask(task.id)}
              data-purpose="today-task-row"
              className="flex min-h-[40px] items-center gap-3 rounded-xl border border-outline-variant bg-background px-4 py-2 transition-colors hover:bg-surface-container cursor-pointer"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleTask(task.id);
                }}
                aria-label={`Mark ${task.title} as ${task.is_completed ? 'incomplete' : 'complete'}`}
                className={`flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 ${
                  task.is_completed
                    ? 'bg-primary text-on-primary'
                    : 'border border-outline-variant text-transparent hover:border-primary'
                }`}
              >
                {task.is_completed ? (
                  <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
                ) : null}
              </button>
              <p
                className={`font-sans text-[13px] leading-snug break-words ${
                  task.is_completed
                    ? 'text-outline line-through'
                    : 'font-medium text-on-surface'
                }`}
              >
                {task.title}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
