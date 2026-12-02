'use client';

import React from 'react';
import { Check, Clock, CheckCircle2, Play, Maximize2, Lightbulb } from 'lucide-react';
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
  deadlines48hCount,
  pendingHabitsCount,
  focusInsight,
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
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
      <div className="flex flex-1 min-h-0 flex-col gap-2">
        {/* Top Priority Panel */}
        <div
          className="shrink-0 rounded-xl border border-outline-variant bg-surface-container p-3 lg:px-4 lg:py-[clamp(10px,1.5dvh,15px)]"
          data-purpose="today-featured-block"
        >
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-outline">
              Top Priority
            </span>
            <div className="flex items-center gap-2">
              <span className="font-sans text-[12px] text-outline">
                Ready for today?
              </span>
              {topPriorityTask && (
                <button
                  type="button"
                  onClick={() => onToggleTask(topPriorityTask.id)}
                  aria-label={`Mark ${topPriorityTask.title} as complete`}
                  title="Mark top priority complete"
                  className="flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full border border-outline-variant bg-background text-transparent transition-colors hover:border-primary hover:bg-primary/10 hover:text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <p className="font-sans text-title-md font-semibold text-on-surface tracking-tight mb-2 leading-snug">
            {topPriorityTask ? topPriorityTask.title : 'Set your top priority for today'}
          </p>

          {isTimerLive ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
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
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={topPriorityTask ? onStartDay : onAddTask}
                data-purpose="today-start-focus-btn"
                className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-primary px-3.5 font-sans text-[12px] font-medium text-on-primary transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
              >
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>{topPriorityTask ? 'Start my day' : 'Add top priority'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Context Pills */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-background px-2.5 py-1 text-on-surface">
            <Clock className="h-3 w-3 shrink-0 text-error" aria-hidden="true" />
            <span className="font-mono text-[11px]" style={LINING_NUMS_STYLE}>
              {deadlines48hCount} {deadlines48hCount === 1 ? 'deadline' : 'deadlines'} in 48h
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-background px-2.5 py-1 text-on-surface">
            <CheckCircle2 className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
            <span className="font-mono text-[11px]" style={LINING_NUMS_STYLE}>
              {pendingHabitsCount} {pendingHabitsCount === 1 ? 'habit' : 'habits'} pending
            </span>
          </div>
        </div>

        {/* Today's Plan Task List */}
        <div className="flex flex-1 min-h-0 flex-col">
          <div className="flex shrink-0 items-center justify-between mb-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-outline">
              Today&apos;s plan
            </span>
            <div className="flex items-center gap-2">
              <span
                className="font-mono text-[11px] text-outline"
                style={LINING_NUMS_STYLE}
              >
                {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} scheduled
              </span>
              <button
                type="button"
                onClick={onAddTask}
                className="font-mono text-[11px] font-medium text-primary hover:underline cursor-pointer"
              >
                + Add
              </button>
            </div>
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              compact={true}
              title="No tasks scheduled for today yet."
              action={
                <button
                  type="button"
                  onClick={onAddTask}
                  className="font-mono text-[11px] font-medium text-primary hover:underline cursor-pointer"
                >
                  Add your first task
                </button>
              }
            />
          ) : displayTasks.length === 0 ? (
            <div className="rounded-xl border border-outline-variant bg-background px-3 py-2 text-center font-sans text-body-xs text-outline">
              No other tasks scheduled for today.
            </div>
          ) : (
            <div
              className="flex-1 min-h-0 overflow-y-auto space-y-2 lg:space-y-[clamp(6px,1.15dvh,11px)] pr-0.5"
              data-purpose="today-morning-plan-list"
            >
              {displayTasks.map((task) => {
                return (
                  <div
                    key={task.id}
                    onClick={() => onSelectTask(task.id)}
                    data-purpose="today-task-row"
                    className="flex min-h-[38px] lg:min-h-[clamp(34px,4.4dvh,42px)] items-center justify-between gap-2.5 rounded-xl border border-outline-variant bg-background px-4 py-1.5 transition-colors hover:bg-surface-container cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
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
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Insight Footer (only shown when >= 14 days of focus data exist) */}
      {focusInsight.hasEnoughData && focusInsight.insightText && (
        <div className="flex shrink-0 items-center gap-2 border-t border-outline-variant/60 pt-2 text-on-surface-variant">
          <Lightbulb className="h-4 w-4 shrink-0 text-on-tertiary-container" aria-hidden="true" />
          <span className="font-sans text-body-xs">{focusInsight.insightText}</span>
        </div>
      )}
    </div>
  );
}
