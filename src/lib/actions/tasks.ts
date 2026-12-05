'use server';

import { createClient } from '@/lib/supabase/server';
import {
  DEV_BYPASS_MUTATION_ERROR,
  getAuthenticatedUser,
} from '@/lib/supabase/dev-auth';
import { revalidatePath, revalidateTag } from 'next/cache';
import type { Task, InsertTask, UpdateTask } from '@/types/database.types';
import type { ActionResponse } from '@/types/action.types';
import { formatErrorMessage } from '@/lib/utils/errors';
import { getLocalDateString, getTodayDate } from '@/lib/utils/date';
import {
  createTaskSchema,
  updateTaskSchema,
  toggleTaskSchema,
  updateTaskStatusSchema,
  updateTaskPrioritySchema,
  deleteTaskSchema,
  formatZodError,
} from '@/lib/validations';

export interface TaskWithProject extends Task {
  project?: {
    id: string;
    title: string;
    slug: string;
  } | null;
}

/**
 * Fetch tasks for the authenticated user, optionally with linked project data.
 * Safe query returning an array of tasks with zero unhandled exceptions.
 *
 * When querying for a specific date view (`selectedDate`, e.g., '2026-10-20'),
 * completed tasks are strictly segregated: a completed task appears ONLY on the
 * date it was actually completed (completed_at), regardless of original due_date.
 */
export async function getTasks(selectedDate?: string): Promise<TaskWithProject[]> {
  try {
    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    if (isBypass || !user) return [];

    const { data, error } = await supabase
      .from('tasks')
      .select(`
        *,
        project:projects(id, title, slug)
      `)
      .eq('user_id', user.id)
      .order('is_completed', { ascending: true })
      .order('priority', { ascending: false })
      .order('due_date', { ascending: true, nullsFirst: false });

    if (error) {
      console.error('Error fetching tasks:', error);
      return [];
    }

    if (!data || !Array.isArray(data)) {
      return [];
    }

    const tasks = data as unknown as TaskWithProject[];

    // When querying for a specific date view, strictly segregate completed tasks:
    // A completed task must appear only on the date it was completed_at.
    if (selectedDate) {
      return tasks.filter((task) => {
        if (!task.is_completed) return true;
        const taskCompletedDate = getLocalDateString(task.completed_at || task.created_at);
        return taskCompletedDate === selectedDate;
      });
    }

    return tasks;
  } catch (err) {
    console.error('Unhandled error in getTasks:', err);
    return [];
  }
}

/**
 * Fetch completed tasks for a specific localized date.
 * Prevents UTC timezone drift by comparing localized YYYY-MM-DD from completed_at.
 */
export async function getCompletedTasksForDate(
  selectedDate?: string
): Promise<TaskWithProject[]> {
  const targetDate = selectedDate || getTodayDate();
  const allTasks = await getTasks();
  return allTasks.filter(
    (t) =>
      t.is_completed &&
      getLocalDateString(t.completed_at || t.created_at) === targetDate
  );
}

/**
 * Create a new task with strict Zod validation.
 * Uses .maybeSingle() to safely handle single-row returns without coercion errors.
 */
export async function createTask(
  prevState: unknown,
  formData: FormData
): Promise<ActionResponse<Task>> {
  try {
    const rawEstimatedMinutes = formData.get('estimated_minutes');
    const parsed = createTaskSchema.safeParse({
      title: formData.get('title'),
      description: formData.get('description'),
      dueDate: formData.get('dueDate') || null,
      priority: formData.get('priority'),
      projectId: formData.get('projectId') || null,
      estimated_minutes: rawEstimatedMinutes === null ? undefined : rawEstimatedMinutes,
    });

    if (!parsed.success) {
      return { success: false, error: formatZodError(parsed.error) };
    }

    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    if (isBypass || !user) {
      return { success: false, error: DEV_BYPASS_MUTATION_ERROR };
    }

    const newTask: InsertTask = {
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      due_date: parsed.data.dueDate || null,
      priority: parsed.data.priority,
      project_id: parsed.data.projectId || null,
      ...(parsed.data.estimated_minutes !== undefined
        ? { estimated_minutes: parsed.data.estimated_minutes }
        : {}),
      is_completed: false,
      sort_order: 0,
    };

    const { data, error } = await supabase
      .from('tasks')
      .insert(newTask)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error creating task:', error);
      return { success: false, error: formatErrorMessage(error) };
    }

    const createdTask = data as Task | null;
    if (!createdTask) {
      return { success: false, error: 'Task was created but could not be retrieved.' };
    }

    revalidatePath('/tasks');
    revalidatePath('/dashboard');
    revalidatePath('/');
    try {
      revalidateTag('projects-metrics', 'max');
    } catch {
      // Invariant: outside Next.js request context (e.g. tests)
    }
    return { success: true, data: createdTask };
  } catch (err) {
    console.error('Unhandled error in createTask:', err);
    return { success: false, error: formatErrorMessage(err) };
  }
}

export interface TaskStatusResponse {
  id: string;
  is_completed: boolean;
  in_progress: boolean;
}

/**
 * Update task status (is_completed and/or in_progress).
 * Executed silently in the background with zero-latency optimistic UI support.
 * Uses .maybeSingle() to prevent "Cannot coerce the result to a single JSON object" crashes.
 */
export async function updateTaskStatus(
  taskId: string,
  updates: { is_completed?: boolean; in_progress?: boolean }
): Promise<ActionResponse<TaskStatusResponse>> {
  try {
    const parsed = updateTaskStatusSchema.safeParse({ taskId, ...updates });
    if (!parsed.success) {
      return { success: false, error: formatZodError(parsed.error) };
    }

    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    if (isBypass || !user) {
      return { success: false, error: DEV_BYPASS_MUTATION_ERROR };
    }

    const updateData: UpdateTask = {};
    if (typeof parsed.data.is_completed === 'boolean') {
      updateData.is_completed = parsed.data.is_completed;
      updateData.completed_at = parsed.data.is_completed ? new Date().toISOString() : null;
      if (parsed.data.is_completed) {
        updateData.in_progress = false;
      }
    }
    if (typeof parsed.data.in_progress === 'boolean') {
      updateData.in_progress = parsed.data.in_progress;
      if (parsed.data.in_progress) {
        updateData.is_completed = false;
        updateData.completed_at = null;
      }
    }

    let { data, error } = await supabase
      .from('tasks')
      .update(updateData)
      .eq('id', parsed.data.taskId)
      .eq('user_id', user.id)
      .select('id, is_completed, in_progress')
      .maybeSingle();

    // Graceful fallback if database column hasn't migrated yet on remote
    if (error && error.message?.includes('in_progress')) {
      const fallbackUpdate: UpdateTask = {
        is_completed: updateData.is_completed,
        completed_at: updateData.completed_at,
      };
      const fallbackRes = await supabase
        .from('tasks')
        .update(fallbackUpdate)
        .eq('id', parsed.data.taskId)
        .eq('user_id', user.id)
        .select('id, is_completed')
        .maybeSingle();

      data = fallbackRes.data
        ? {
            ...fallbackRes.data,
            in_progress: (updateData.in_progress as boolean) ?? false,
          }
        : null;
      error = fallbackRes.error;
    }

    if (error) {
      console.error('Error updating task status:', error);
      return { success: false, error: formatErrorMessage(error) };
    }

    revalidatePath('/tasks');
    revalidatePath('/dashboard');
    revalidatePath('/');
    try {
      revalidateTag('projects-metrics', 'max');
    } catch {
      // Invariant: outside Next.js request context (e.g. tests)
    }
    return {
      success: true,
      data: {
        id: data?.id || taskId,
        is_completed: data?.is_completed ?? ((updateData.is_completed as boolean) ?? false),
        in_progress: data?.in_progress ?? ((updateData.in_progress as boolean) ?? false),
      },
    };
  } catch (err) {
    console.error('Unhandled error in updateTaskStatus:', err);
    return { success: false, error: formatErrorMessage(err) };
  }
}

/**
 * Toggle task completion state (backward compatible wrapper around updateTaskStatus).
 */
export async function toggleTask(
  taskId: string,
  targetCompletedState: boolean
): Promise<ActionResponse<{ id: string; is_completed: boolean; in_progress: boolean }>> {
  return updateTaskStatus(taskId, { is_completed: targetCompletedState });
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  dueDate?: string | null;
  priority?: number;
  projectId?: string | null;
  estimated_minutes?: number | null;
}

/**
 * Update mutable fields on a task (such as title, priority, due date, or estimated_minutes).
 */
export async function updateTask(
  taskId: string,
  updates: UpdateTaskInput
): Promise<ActionResponse<TaskWithProject>> {
  try {
    const parsed = updateTaskSchema.safeParse({ taskId, ...updates });
    if (!parsed.success) {
      return { success: false, error: formatZodError(parsed.error) };
    }

    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    if (isBypass || !user) {
      return { success: false, error: DEV_BYPASS_MUTATION_ERROR };
    }

    const updatePayload: UpdateTask = {
      updated_at: new Date().toISOString(),
    };

    if (parsed.data.title !== undefined) updatePayload.title = parsed.data.title;
    if (parsed.data.description !== undefined) updatePayload.description = parsed.data.description;
    if (parsed.data.dueDate !== undefined) updatePayload.due_date = parsed.data.dueDate;
    if (parsed.data.priority !== undefined) updatePayload.priority = parsed.data.priority;
    if (parsed.data.projectId !== undefined) updatePayload.project_id = parsed.data.projectId;
    if (parsed.data.estimated_minutes !== undefined) {
      updatePayload.estimated_minutes = parsed.data.estimated_minutes;
    }

    const { data, error } = await supabase
      .from('tasks')
      .update(updatePayload)
      .eq('id', parsed.data.taskId)
      .eq('user_id', user.id)
      .select(`
        *,
        project:projects(id, title, slug)
      `)
      .maybeSingle();

    if (error) {
      console.error('Error updating task:', error);
      return { success: false, error: formatErrorMessage(error) };
    }

    if (!data) {
      return { success: false, error: 'Task not found.' };
    }

    revalidatePath('/tasks');
    revalidatePath('/dashboard');
    revalidatePath('/');
    try {
      revalidateTag('projects-metrics', 'max');
    } catch {
      // Invariant: outside Next.js request context (e.g. tests)
    }

    return { success: true, data: data as unknown as TaskWithProject };
  } catch (err) {
    console.error('Unhandled error in updateTask:', err);
    return { success: false, error: formatErrorMessage(err) };
  }
}

/**
 * Update task priority (1 = Low, 2 = Medium, 3 = High, 4 = Urgent).
 */
export async function updateTaskPriority(
  taskId: string,
  priority: number
): Promise<ActionResponse> {
  try {
    const parsed = updateTaskPrioritySchema.safeParse({ taskId, priority });
    if (!parsed.success) {
      return { success: false, error: formatZodError(parsed.error) };
    }

    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    if (isBypass || !user) {
      return { success: false, error: DEV_BYPASS_MUTATION_ERROR };
    }

    const { error } = await supabase
      .from('tasks')
      .update({ priority: parsed.data.priority })
      .eq('id', parsed.data.taskId)
      .eq('user_id', user.id);

    if (error) {
      console.error('Error updating task priority:', error);
      return { success: false, error: formatErrorMessage(error) };
    }

    revalidatePath('/tasks');
    return { success: true };
  } catch (err) {
    console.error('Unhandled error in updateTaskPriority:', err);
    return { success: false, error: formatErrorMessage(err) };
  }
}

/**
 * Delete task by ID.
 */
export async function deleteTask(taskId: string): Promise<ActionResponse> {
  try {
    const parsed = deleteTaskSchema.safeParse({ taskId });
    if (!parsed.success) {
      return { success: false, error: formatZodError(parsed.error) };
    }

    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    if (isBypass || !user) {
      return { success: false, error: DEV_BYPASS_MUTATION_ERROR };
    }

    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', parsed.data.taskId)
      .eq('user_id', user.id);

    if (error) {
      console.error('Error deleting task:', error);
      return { success: false, error: formatErrorMessage(error) };
    }

    revalidatePath('/tasks');
    revalidatePath('/dashboard');
    revalidatePath('/');
    try {
      revalidateTag('projects-metrics', 'max');
    } catch {
      // Invariant: outside Next.js request context (e.g. tests)
    }
    return { success: true };
  } catch (err) {
    console.error('Unhandled error in deleteTask:', err);
    return { success: false, error: formatErrorMessage(err) };
  }
}

import {
  logFocusSession as logFocusSessionInternal,
  type LogFocusSessionParams,
  type FocusSessionResult,
} from './focus-session';

export type { LogFocusSessionParams, FocusSessionResult };

/**
 * Bind and mark a task as in_progress when focus session starts.
 * Revalidates relevant paths and triggers zero-latency UI updates.
 */
export async function startTaskFocus(
  taskId: string
): Promise<ActionResponse<TaskStatusResponse>> {
  return updateTaskStatus(taskId, { in_progress: true });
}

/**
 * Telemetry Server Action wrapper: Records completed focus session telemetry in Supabase.
 */
export async function logFocusSession(
  params: LogFocusSessionParams
): Promise<ActionResponse<FocusSessionResult>> {
  return logFocusSessionInternal(params);
}
