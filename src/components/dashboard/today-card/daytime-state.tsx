'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, Maximize2, Play, Plus } from 'lucide-react';
import type { DailyMinimumChecklist, FocusInsight } from '@/lib/daily-loop/types';
import type { TodayTaskItem } from './morning-state';
import { filterIncompleteTodayTasks, toggleExpandedTaskId } from './today-tasks';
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

function formatShortDueChip(dueDate?: string | null): string | null {
  if (!dueDate) return null;
  const isoDay = dueDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDay)) return null;
  const [, month, day] = isoDay.split('-');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIdx = Number(month) - 1;
  if (monthIdx < 0 || monthIdx > 11) return null;
  return `${monthNames[monthIdx]} ${Number(day)}`;
}

export function DaytimeState({
  tasks,
  activeTimer = null,
  onSelectTask,
  onToggleTask,
  onStartFocus,
  onOpenFocusView,
  onOpenSmartInput,
}: DaytimeStateProps) {
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [selectedMinutes, setSelectedMinutes] = useState<number>(25);
  const [isDurationMenuOpen, setIsDurationMenuOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const incompleteTasks = filterIncompleteTodayTasks(tasks);
  const activeExpandedId =
    expandedTaskId && incompleteTasks.some((t) => t.id === expandedTaskId)
      ? expandedTaskId
      : null;

  const isTimerLive =
    activeTimer !== null &&
    (activeTimer.status === 'running' ||
      activeTimer.status === 'paused' ||
      activeTimer.status === 'break');

  const handleToggleExpand = (taskId: string) => {
    setIsDurationMenuOpen(false);
    setExpandedTaskId((prev) => {
      const next = toggleExpandedTaskId(prev, taskId);
      if (next) {
        onSelectTask(next);
      }
      return next;
    });
  };

  const handleCompleteTask = (taskId: string) => {
    if (activeExpandedId === taskId) {
      setExpandedTaskId(null);
      setIsDurationMenuOpen(false);
    }
    onToggleTask(taskId);
  };

  const handleLaunchFocus = (task: TodayTaskItem) => {
    setIsDurationMenuOpen(false);
    onStartFocus?.(selectedMinutes, task.id, task.title);
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <div className="flex flex-col gap-2">
        {incompleteTasks.length === 0 ? (
          <EmptyState compact={true} title="All clear for today." />
        ) : (
          <div
            className="flex flex-col gap-2"
            data-purpose="today-focus-queue-list"
          >
            <AnimatePresence initial={false}>
              {incompleteTasks.map((task) => {
                const isExpanded = activeExpandedId === task.id;
                const dueChip = formatShortDueChip(task.due_date);
                const panelId = `today-task-panel-${task.id}`;

                return (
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
                    className="overflow-hidden rounded-[12px] border"
                    data-purpose="today-task-row"
                    data-expanded={isExpanded ? 'true' : 'false'}
                  >
                    <div className="flex min-h-[56px] items-center gap-3 px-4 py-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCompleteTask(task.id);
                        }}
                        aria-label={`Mark ${task.title} complete`}
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-transparent transition-colors hover:border-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
                      />

                      <button
                        type="button"
                        onClick={() => handleToggleExpand(task.id)}
                        aria-expanded={isExpanded}
                        aria-controls={panelId}
                        className="flex flex-1 min-w-0 items-center justify-between gap-2 rounded text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
                      >
                        <span className="min-w-0 flex-1 font-sans text-[14px] leading-5 font-medium text-on-surface break-words">
                          {task.title}
                        </span>

                        {(task.project?.title || dueChip) && (
                          <span className="inline-flex shrink-0 items-center gap-1.5">
                            {task.project?.title && (
                              <span className="rounded-full border border-outline-variant px-2 py-0.5 font-mono text-[11px] leading-4 text-on-surface-variant">
                                {task.project.title}
                              </span>
                            )}
                            {dueChip && (
                              <span
                                className="rounded-full border border-outline-variant px-2 py-0.5 font-mono text-[11px] leading-4 text-on-surface-variant"
                                style={LINING_NUMS_STYLE}
                              >
                                {dueChip}
                              </span>
                            )}
                          </span>
                        )}

                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-on-surface-variant ${
                            reduceMotion ? '' : 'transition-transform duration-200'
                          } ${isExpanded ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          id={panelId}
                          initial={reduceMotion ? false : { opacity: 0, height: 0 }}
                          animate={{
                            opacity: 1,
                            height: 'auto',
                            transition: {
                              duration: reduceMotion ? 0 : 0.2,
                              ease: 'easeOut',
                            },
                          }}
                          exit={
                            reduceMotion
                              ? { opacity: 0, transition: { duration: 0 } }
                              : {
                                  opacity: 0,
                                  height: 0,
                                  transition: { duration: 0.2, ease: 'easeIn' },
                                }
                          }
                          className="overflow-hidden"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="px-4 pb-3.5 pt-0.5 pl-11">
                            {isTimerLive && activeTimer ? (
                              <div className="flex w-full flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2">
                                  <span className="relative flex h-2 w-2 shrink-0">
                                    {activeTimer.status === 'running' && !reduceMotion && (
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
                                  onClick={() => handleLaunchFocus(task)}
                                  className="flex h-8 items-center gap-2 rounded-l-full px-3 font-sans text-[12px] leading-4 font-medium transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
                                  style={LINING_NUMS_STYLE}
                                >
                                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                                  <span>Start Focus ({selectedMinutes}m)</span>
                                </button>
                                <div
                                  className="w-px bg-current opacity-20 my-1.5"
                                  aria-hidden="true"
                                />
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
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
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
