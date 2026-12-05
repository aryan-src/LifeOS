'use client';

import React, { useOptimistic, useState, useTransition, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TaskItem } from './task-item';
import { TaskCreateInput } from './task-create-input';
import {
  updateTask,
  updateTaskStatus,
  deleteTask,
  updateTaskPriority,
  type TaskWithProject,
  type UpdateTaskInput,
} from '@/lib/actions/tasks';
import type { ProjectOption } from '@/lib/actions/projects-options';
import { getTodayDate, getLocalDateString } from '@/lib/utils/date';
import {
  GlassCalendar,
  type CalendarProjectItem,
} from '@/components/ui/glass-calendar';
import { TasksFocusTimer } from './tasks-focus-timer';
import { WeeklyVelocityCard } from './weekly-velocity-card';
import { LinkedProjectsCard } from './linked-projects-card';
import { HourlyTimeblocks } from './hourly-timeblocks';
import { isValidUuid } from '@/lib/validations';
import { AlertTriangle, CheckCircle2, Target, ChevronDown } from 'lucide-react';

interface TaskChecklistProps {
  initialTasks: TaskWithProject[];
  projects: ProjectOption[];
  projectDeadlines?: CalendarProjectItem[];
  initialSelectedDate?: string;
}

type FilterTab = 'today' | 'upcoming' | 'completed' | 'all';

type TaskOptimisticAction =
  | { type: 'toggle-complete'; taskId: string; targetState: boolean }
  | { type: 'toggle-in-progress'; taskId: string; targetState: boolean }
  | { type: 'update-priority'; taskId: string; priority: number }
  | { type: 'update-task'; taskId: string; updates: UpdateTaskInput }
  | { type: 'delete'; taskId: string };

export function TaskChecklist({
  initialTasks,
  projects,
  projectDeadlines,
  initialSelectedDate,
}: TaskChecklistProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('today');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [boundTaskId, setBoundTaskId] = useState<string | null>(null);
  const [completedExpanded, setCompletedExpanded] = useState<boolean>(true);
  const todayStr = getTodayDate();
  const [selectedDueDate, setSelectedDueDate] = useState<string>(
    initialSelectedDate || todayStr
  );
  const [, startTransition] = useTransition();

  // Non-blocking tab change using React 19 concurrent transitions
  const handleTabChange = (tab: FilterTab) => {
    startTransition(() => {
      setActiveTab(tab);
    });
  };

  // React 19 native useOptimistic:
  // Instantaneous (0ms) visual update for Complete, Undo, and In Progress states
  const [optimisticTasks, setOptimisticTasks] = useOptimistic(
    initialTasks,
    (state: TaskWithProject[], update: TaskOptimisticAction) => {
      if (update.type === 'toggle-complete') {
        return state.map((task) =>
          task.id === update.taskId
            ? {
                ...task,
                is_completed: update.targetState,
                in_progress: update.targetState ? false : task.in_progress,
                completed_at: update.targetState
                  ? new Date().toISOString()
                  : null,
              }
            : task
        );
      }
      if (update.type === 'toggle-in-progress') {
        return state.map((task) =>
          task.id === update.taskId
            ? {
                ...task,
                in_progress: update.targetState,
                is_completed: update.targetState ? false : task.is_completed,
                completed_at: update.targetState ? null : task.completed_at,
              }
            : task
        );
      }
      if (update.type === 'update-priority') {
        return state.map((task) =>
          task.id === update.taskId
            ? {
                ...task,
                priority: update.priority,
              }
            : task
        );
      }
      if (update.type === 'update-task') {
        return state.map((task) =>
          task.id === update.taskId
            ? {
                ...task,
                ...(update.updates.title !== undefined ? { title: update.updates.title } : {}),
                ...(update.updates.dueDate !== undefined ? { due_date: update.updates.dueDate } : {}),
                ...(update.updates.priority !== undefined ? { priority: update.updates.priority } : {}),
                ...(update.updates.estimated_minutes !== undefined
                  ? { estimated_minutes: update.updates.estimated_minutes }
                  : {}),
              }
            : task
        );
      }
      if (update.type === 'delete') {
        return state.filter((task) => task.id !== update.taskId);
      }
      return state;
    }
  );

  // Toggle complete state (with instant undo support)
  const handleToggleComplete = (taskId: string, targetState: boolean) => {
    setErrorMessage(null);

    startTransition(async () => {
      // 1. Instantly apply optimistic visual update
      setOptimisticTasks({ type: 'toggle-complete', taskId, targetState });

      try {
        // 2. Execute Server Action silently in the background
        const response = await updateTaskStatus(taskId, {
          is_completed: targetState,
          in_progress: targetState ? false : undefined,
        });

        // 3. Catch failure and notify via Toast/Banner if rollback happens
        if (!response.success) {
          setErrorMessage(
            response.error || 'Failed to update task. Changes were rolled back.'
          );
        }
      } catch (err) {
        console.error('[TaskChecklist] Unhandled error updating task status:', err);
        setErrorMessage('Failed to update task due to a connection or server error.');
      }
    });
  };

  // Toggle in-progress state (strictly guarded to valid UUID task IDs)
  const handleToggleInProgress = (taskId: string, targetState: boolean) => {
    if (!isValidUuid(taskId)) return;
    setErrorMessage(null);

    startTransition(async () => {
      // 1. Instantly apply optimistic visual update
      setOptimisticTasks({ type: 'toggle-in-progress', taskId, targetState });

      try {
        // 2. Execute Server Action silently in the background
        const response = await updateTaskStatus(taskId, {
          in_progress: targetState,
          is_completed: targetState ? false : undefined,
        });

        // 3. Catch failure and notify via Toast/Banner if rollback happens
        if (!response.success) {
          setErrorMessage(
            response.error ||
              'Failed to update in-progress status. Changes were rolled back.'
          );
        }
      } catch (err) {
        console.error('[TaskChecklist] Unhandled error updating in-progress status:', err);
        setErrorMessage('Failed to update in-progress status due to a connection or server error.');
      }
    });
  };

  // Toggle in-progress with dynamic Focus Timer binding synchronization
  const handleToggleTaskInProgressWithBinding = (taskId: string, inProgress: boolean) => {
    handleToggleInProgress(taskId, inProgress);
    if (inProgress) {
      setBoundTaskId(taskId);
    } else if (boundTaskId === taskId) {
      setBoundTaskId(null);
    }
  };

  const handleDelete = (taskId: string) => {
    setErrorMessage(null);

    startTransition(async () => {
      setOptimisticTasks({ type: 'delete', taskId });
      try {
        const response = await deleteTask(taskId);
        if (!response.success) {
          setErrorMessage(response.error || 'Failed to delete task.');
        }
      } catch (err) {
        console.error('[TaskChecklist] Unhandled error deleting task:', err);
        setErrorMessage('Failed to delete task due to a connection or server error.');
      }
    });
  };

  const handleUpdatePriority = (taskId: string, priority: number) => {
    setErrorMessage(null);

    startTransition(async () => {
      setOptimisticTasks({ type: 'update-priority', taskId, priority });
      try {
        const response = await updateTaskPriority(taskId, priority);
        if (!response.success) {
          setErrorMessage(response.error || 'Failed to update priority.');
        }
      } catch (err) {
        console.error('[TaskChecklist] Unhandled error updating priority:', err);
        setErrorMessage('Failed to update priority due to a connection or server error.');
      }
    });
  };

  const handleUpdateTask = (taskId: string, updates: UpdateTaskInput) => {
    setErrorMessage(null);

    startTransition(async () => {
      setOptimisticTasks({ type: 'update-task', taskId, updates });
      try {
        const response = await updateTask(taskId, updates);
        if (!response.success) {
          setErrorMessage(response.error || 'Failed to update task.');
        }
      } catch (err) {
        console.error('[TaskChecklist] Unhandled error updating task:', err);
        setErrorMessage('Failed to update task due to a connection or server error.');
      }
    });
  };

  // Active deliverables (tasks that are NOT completed)
  const deliverables = useMemo(() => {
    if (activeTab === 'completed') return [];
    return optimisticTasks.filter((task) => {
      if (task.is_completed) return false;
      if (activeTab === 'upcoming') {
        return task.due_date && task.due_date > selectedDueDate;
      }
      if (activeTab === 'today') {
        return !task.due_date || task.due_date <= selectedDueDate;
      }
      return true; // 'all'
    });
  }, [optimisticTasks, activeTab, selectedDueDate]);

  // Completed tasks (strictly date-segregated by localized completed_at)
  // A task appears in the Completed Tasks section ONLY on the date it was completed.
  const completedTasks = useMemo(() => {
    return optimisticTasks.filter((task) => {
      if (!task.is_completed) return false;
      if (activeTab === 'all') {
        return true;
      }
      // For both 'today' (default view) and 'completed' tab:
      // Strictly match localized YYYY-MM-DD from completed_at against selectedDueDate.
      const taskCompletedDate = getLocalDateString(task.completed_at || task.created_at);
      return taskCompletedDate === selectedDueDate;
    });
  }, [optimisticTasks, activeTab, selectedDueDate]);

  // Total items shown in current view
  const totalItemsShown = deliverables.length + completedTasks.length;

  // Memoize tab counts strictly localized to selected date view
  const counts = useMemo(
    () => ({
      today: optimisticTasks.filter(
        (t) => (!t.due_date || t.due_date <= selectedDueDate) && !t.is_completed
      ).length,
      upcoming: optimisticTasks.filter(
        (t) => !t.is_completed && t.due_date && t.due_date > selectedDueDate
      ).length,
      completed: optimisticTasks.filter((t) => {
        if (!t.is_completed) return false;
        const taskCompletedDate = getLocalDateString(t.completed_at || t.created_at);
        return taskCompletedDate === selectedDueDate;
      }).length,
    }),
    [optimisticTasks, selectedDueDate]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
      {/* Primary Tasks Column (8 Cols) */}
      <div className="lg:col-span-8 flex flex-col gap-space-lg">
        {/* Toast Error Alert Banner */}
        {errorMessage && (
          <div className="flex items-center justify-between rounded-lg border border-error/30 bg-error-container p-3 text-on-error-container font-body-sm text-body-sm">
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-xs hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 1. Notion-style Quick Task Creation Bar */}
        <TaskCreateInput
          projects={projects}
          selectedDueDate={selectedDueDate}
          onError={(err) => setErrorMessage(err)}
        />

        {/* 2. Filter & View Tabs with Actions */}
        <div className="flex flex-wrap items-center justify-between gap-space-sm py-space-xs">
          {/* Segmented Filter Pills */}
          <div className="flex items-center gap-1 p-1 bg-[#F5F3EC] dark:bg-zinc-900 border border-borderWarm dark:border-zinc-800 rounded-xl">
            <button
              type="button"
              onClick={() => handleTabChange('today')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'today'
                  ? 'bg-ivory text-textMain shadow-xs border border-borderWarm/60 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700 font-semibold'
                  : 'text-textMuted dark:text-zinc-400 hover:text-textMain dark:hover:text-zinc-200 hover:bg-[#FAF9F5]/70 dark:hover:bg-zinc-800/50'
              }`}
            >
              <span>Today &amp; Overdue</span>
              <span
                className={`px-1.5 py-0.2 rounded-full font-mono text-[11px] tabular-nums ${
                  activeTab === 'today'
                    ? 'bg-[#FAF9F5] text-textMain border border-borderWarm/50 dark:bg-zinc-700 dark:text-zinc-200'
                    : 'text-textSubtle dark:text-zinc-500'
                }`}
              >
                {counts.today}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('upcoming')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'upcoming'
                  ? 'bg-ivory text-textMain shadow-xs border border-borderWarm/60 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700 font-semibold'
                  : 'text-textMuted dark:text-zinc-400 hover:text-textMain dark:hover:text-zinc-200 hover:bg-[#FAF9F5]/70 dark:hover:bg-zinc-800/50'
              }`}
            >
              <span>Upcoming</span>
              <span
                className={`px-1.5 py-0.2 rounded-full font-mono text-[11px] tabular-nums ${
                  activeTab === 'upcoming'
                    ? 'bg-[#FAF9F5] text-textMain border border-borderWarm/50 dark:bg-zinc-700 dark:text-zinc-200'
                    : 'text-textSubtle dark:text-zinc-500'
                }`}
              >
                {counts.upcoming}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('completed')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'completed'
                  ? 'bg-ivory text-textMain shadow-xs border border-borderWarm/60 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700 font-semibold'
                  : 'text-textMuted dark:text-zinc-400 hover:text-textMain dark:hover:text-zinc-200 hover:bg-[#FAF9F5]/70 dark:hover:bg-zinc-800/50'
              }`}
            >
              <span>Completed</span>
              <span
                className={`px-1.5 py-0.2 rounded-full font-mono text-[11px] tabular-nums ${
                  activeTab === 'completed'
                    ? 'bg-[#FAF9F5] text-textMain border border-borderWarm/50 dark:bg-zinc-700 dark:text-zinc-200'
                    : 'text-textSubtle dark:text-zinc-500'
                }`}
              >
                {counts.completed}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all hidden sm:inline-flex cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-ivory text-textMain shadow-xs border border-borderWarm/60 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700 font-semibold'
                  : 'text-textMuted dark:text-zinc-400 hover:text-textMain dark:hover:text-zinc-200 hover:bg-[#FAF9F5]/70 dark:hover:bg-zinc-800/50'
              }`}
            >
              All Tasks
            </button>
          </div>

          <div className="flex items-center gap-1 text-stone-400 dark:text-zinc-500 font-mono text-xs tabular-nums">
            <span>{totalItemsShown} items shown</span>
          </div>
        </div>

        {/* 3. Primary Section: Deliverables (Active & In Progress tasks) */}
        {activeTab !== 'completed' && (
          <div
            className="flex flex-col gap-space-sm"
            data-purpose="deliverables-section"
          >
            <div className="flex items-center justify-between px-space-xs pt-space-xs">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-stone-600 dark:text-zinc-400" />
                <h2 className="font-headline-sm text-headline-sm text-on-surface dark:text-zinc-100 font-medium">
                  Deliverables
                </h2>
                <span className="font-label-sm text-label-sm bg-surface-container dark:bg-zinc-800 px-space-xs py-0.5 rounded text-outline dark:text-zinc-400 font-mono">
                  {`${deliverables.length} ${deliverables.length === 1 ? 'item' : 'items'}`}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {deliverables.length === 0 ? (
                <div className="rounded-xl border border-dashed border-outline-variant/60 p-8 text-center bg-surface-container-low/40">
                  <p className="font-body-sm text-body-sm text-stone-500 dark:text-zinc-400 font-medium">
                    All caught up! No active deliverables in this view.
                  </p>
                  <p className="font-label-sm text-label-sm text-stone-400 dark:text-zinc-500 mt-1">
                    Use the quick creation bar above or uncheck completed tasks to reactivate.
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {deliverables.map((task) => (
                    <motion.div
                      key={task.id}
                      layout
                      layoutId={task.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 20, transition: { duration: 0.2 } }}
                      transition={{
                        type: 'spring',
                        stiffness: 450,
                        damping: 32,
                        mass: 0.8,
                      }}
                    >
                      <TaskItem
                        task={task}
                        projects={projects}
                        onToggle={handleToggleComplete}
                        onToggleInProgress={handleToggleTaskInProgressWithBinding}
                        onUpdatePriority={handleUpdatePriority}
                        onUpdateTask={handleUpdateTask}
                        onDelete={handleDelete}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
          </div>
        )}

        {/* 4. Distinct Bottom Section: Collapsible Completed Tasks */}
        {(completedTasks.length > 0 || activeTab === 'completed') && (
          <div
            className="flex flex-col gap-space-sm pt-4 border-t border-stone-200/60 dark:border-zinc-800/60"
            data-purpose="completed-tasks-section"
          >
            <div
              className="flex items-center justify-between px-space-xs pt-space-xs cursor-pointer select-none group"
              onClick={() => setCompletedExpanded(!completedExpanded)}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="font-headline-sm text-headline-sm text-on-surface dark:text-zinc-100 font-medium">
                  Completed Tasks
                </h2>
                <span className="font-label-sm text-label-sm bg-surface-container dark:bg-zinc-800 px-space-xs py-0.5 rounded text-outline dark:text-zinc-400 font-mono">
                  {`${completedTasks.length} ${completedTasks.length === 1 ? 'item' : 'items'}`}
                </span>
              </div>
              <button
                type="button"
                className="p-1 rounded-md text-stone-400 group-hover:text-stone-600 dark:text-zinc-500 dark:group-hover:text-zinc-300 transition-colors cursor-pointer"
                aria-label={completedExpanded ? 'Collapse completed tasks' : 'Expand completed tasks'}
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    completedExpanded ? 'rotate-0' : '-rotate-90'
                  }`}
                />
              </button>
            </div>

            <AnimatePresence initial={false}>
              {completedExpanded && (
                <motion.div
                  key="completed-accordion-content"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-col gap-2 pt-1">
                    {completedTasks.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-outline-variant/60 p-8 text-center bg-surface-container-low/40">
                        <p className="font-body-sm text-body-sm text-stone-500 dark:text-zinc-400">
                          No completed tasks yet. Completed items will appear here.
                        </p>
                      </div>
                    ) : (
                      <AnimatePresence initial={false}>
                        {completedTasks.map((task) => (
                          <motion.div
                            key={task.id}
                            layout
                            layoutId={task.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
                            transition={{
                              type: 'spring',
                              stiffness: 450,
                              damping: 32,
                              mass: 0.8,
                            }}
                          >
                            <TaskItem
                              task={task}
                              projects={projects}
                              onToggle={handleToggleComplete}
                              onToggleInProgress={handleToggleTaskInProgressWithBinding}
                              onUpdatePriority={handleUpdatePriority}
                              onUpdateTask={handleUpdateTask}
                              onDelete={handleDelete}
                            />
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* 5. Weekly Work Velocity & Routines Card */}
        <WeeklyVelocityCard />

        {/* 6. Linked Project Tracks (Active Projects & Roadmap Link) */}
        <LinkedProjectsCard projects={projectDeadlines} />
      </div>

      {/* Right Column: Focus Companion & Context Workspace (4 Cols) */}
      <div className="lg:col-span-4 flex flex-col gap-space-lg">
        {/* Global Focus Timer synced with Today card & Full-Screen Focus Mode */}
        <TasksFocusTimer
          tasks={optimisticTasks
            .filter((t) => !t.is_completed)
            .map((t) => ({ id: t.id, title: t.title }))}
          boundTaskId={boundTaskId}
          onBindTask={(task) => {
            setBoundTaskId(task ? task.id : null);
          }}
          onTaskStatusChange={(taskId, inProgress) => {
            handleToggleInProgress(taskId, inProgress);
          }}
        />

        {/* Interactive Notion-styled Glass Calendar Widget */}
        <div className="flex justify-center">
          <GlassCalendar
            tasks={optimisticTasks}
            projects={projectDeadlines || []}
            selectedDate={new Date(selectedDueDate + 'T00:00:00')}
            onDateSelect={(date) => {
              const formatted = getLocalDateString(date);
              if (formatted) {
                setSelectedDueDate(formatted);
              }
            }}
            onOpenTaskInput={(dateStr) => {
              setSelectedDueDate(dateStr);
            }}
          />
        </div>

        {/* Hourly Focus Blocks & Time Allocation Timeline */}
        <HourlyTimeblocks />
      </div>
    </div>
  );
}

export const DailyTasks = TaskChecklist;
export default TaskChecklist;
