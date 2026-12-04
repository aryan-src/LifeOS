'use client';

import React, { useState } from 'react';
import { Check, ChevronDown, Maximize2, Play, Plus } from 'lucide-react';
import type { DailyMinimumChecklist, FocusInsight } from '@/lib/daily-loop/types';
import type { TodayTaskItem } from './morning-state';
import { EmptyState } from '@/components/ui/empty-state';

const DURATION_PRESETS = [
  { minutes: 15, label: '15m Focus' },
  { minutes: 25, label: '25m Pomodoro' },
  { minutes: 50, label: '50m Deep Block' },
  { minutes: 90, label: '90m Deep Work' },
] as const;

export interface ActiveTimerSnapshot {
  status: 'idle' | 'running' | 'paused' | 'finished' | 'break';
  remainingFormatted: string;
  taskTitle: string | null;
}

export interface DaytimeStateProps {
  tasks: TodayTaskItem[];
  selectedTaskId: string | null;
  checklist: DailyMinimumChecklist;
  focusInsight: FocusInsight;
  activeTimer?: ActiveTimerSnapshot | null;
  onSelectTask: (taskId: string) => void;
  onToggleTask: (taskId: string) => void;
  onStartFocus?: (durationMinutes: number, taskId: string | null, taskTitle: string | null) => void;
  onOpenFocusView?: () => void;
  onOpenSmartInput?: (prefix: string) => void;
}

const LINING_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

export function DaytimeState({
  tasks,
  selectedTaskId,
  activeTimer = null,
  onSelectTask,
  onToggleTask,
  onStartFocus,
  onOpenFocusView,
  onOpenSmartInput,
}: DaytimeStateProps) {
  const [selectedMinutes, setSelectedMinutes] = useState<number>(25);
  const [isDurationMenuOpen, setIsDurationMenuOpen] = useState(false);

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

  const handleLaunchFocus = () => {
    setIsDurationMenuOpen(false);
    onStartFocus?.(selectedMinutes, topPriorityTask?.id ?? null, topPriorityTask?.title ?? null);
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <div className="flex flex-col gap-3">
        {/* Featured Task Focus Launch Block */}
        <div
          className="shrink-0 rounded-[12px] border p-4 flex flex-col items-start gap-3"
          data-purpose="today-featured-block"
        >
          <p className="font-sans text-[14px] leading-5 font-medium text-on-surface">
            {isTimerLive && activeTimer.taskTitle
              ? activeTimer.taskTitle
              : topPriorityTask
              ? topPriorityTask.title
              : 'Pick a task to focus on'}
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
            <div
              className="relative inline-flex items-stretch rounded-full"
              data-purpose="today-start-focus-btn"
            >
              <button
                type="button"
                onClick={handleLaunchFocus}
                className="flex h-8 items-center gap-2 rounded-l-full px-3 font-sans text-[12px] leading-4 font-medium transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
                style={LINING_NUMS_STYLE}
              >
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Start Focus ({selectedMinutes}m)</span>
              </button>
              <div className="w-px bg-current opacity-20 my-1.5" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setIsDurationMenuOpen((prev) => !prev)}
                aria-label="Select focus duration"
                aria-expanded={isDurationMenuOpen}
                className="flex items-center justify-center rounded-r-full px-2.5 transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
              >
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              {isDurationMenuOpen && (
                <div className="absolute left-0 top-full mt-1.5 z-30 w-44 rounded-xl border border-outline-variant bg-surface-container-lowest p-1 shadow-ambient">
                  {DURATION_PRESETS.map((preset) => (
                    <button
                      key={preset.minutes}
                      type="button"
                      onClick={() => {
                        setSelectedMinutes(preset.minutes);
                        setIsDurationMenuOpen(false);
                      }}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-left font-mono text-label-sm transition-colors cursor-pointer ${
                        selectedMinutes === preset.minutes
                          ? 'bg-primary/10 font-semibold text-primary'
                          : 'text-on-surface hover:bg-surface-container'
                      }`}
                      style={LINING_NUMS_STYLE}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Task Rows */}
        {tasks.length === 0 ? (
          <EmptyState compact={true} title="Your focus queue is clear." />
        ) : displayTasks.length === 0 ? (
          <div className="rounded-[12px] border border-outline-variant bg-background px-4 py-2.5 text-center font-sans text-body-xs dash-text-muted">
            No other tasks queued for today.
          </div>
        ) : (
          <div
            className="flex flex-col gap-2"
            data-purpose="today-focus-queue-list"
          >
            {displayTasks.map((task) => (
              <div
                key={task.id}
                data-purpose="today-task-row"
                className="flex min-h-[44px] items-center gap-3 rounded-[12px] border px-4 py-2.5 transition-opacity hover:opacity-95"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  aria-label={`Mark ${task.title} as ${task.is_completed ? 'incomplete' : 'complete'}`}
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 ${
                    task.is_completed
                      ? 'bg-primary text-on-primary'
                      : 'border border-outline-variant bg-surface-container-lowest text-transparent hover:border-primary'
                  }`}
                >
                  {task.is_completed ? (
                    <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
                  ) : null}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTask(task.id)}
                  className={`flex-1 min-w-0 text-left font-sans text-[14px] leading-5 break-words cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 rounded ${
                    task.is_completed
                      ? 'dash-text-muted line-through'
                      : 'font-medium text-on-surface'
                  }`}
                >
                  {task.title}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom-right Add Task Pill CTA */}
      <div className="flex shrink-0 items-center justify-end pt-1">
        <button
          type="button"
          onClick={() => onOpenSmartInput?.('Task: ')}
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
