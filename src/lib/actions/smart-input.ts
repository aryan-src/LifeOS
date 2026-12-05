'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  DEV_BYPASS_MUTATION_ERROR,
  getAuthenticatedUser,
} from '@/lib/supabase/dev-auth';
import {
  createCategory,
  createTransaction,
  deleteTransaction,
  getCategories,
} from '@/lib/actions/finances';
import { createTask, deleteTask, getTasks } from '@/lib/actions/tasks';
import {
  createAssignment,
  deleteAssignment,
  updateAssignment,
} from '@/lib/actions/assignments';
import {
  createHabit,
  deleteHabit,
  getHabits,
  toggleHabitLog,
} from '@/lib/actions/habits';
import {
  createProject,
  deleteProject,
  getProjectsWithMetrics,
  updateProject,
} from '@/lib/actions/projects';
import { createNote, deleteNote } from '@/lib/actions/notes';
import {
  deleteFocusSession,
  logFocusSession,
} from '@/lib/actions/focus-session';
import { formatErrorMessage } from '@/lib/utils/errors';
import { getTodayDate } from '@/lib/utils/date';
import { isValidUuid, estimatedMinutesSchema } from '@/lib/validations';
import { fetchSmartInputContext } from '@/lib/smart-input/server-context';
import {
  isValidCalendarDate,
  normalizeTimeString,
} from '@/lib/smart-input/schema';
import type {
  SmartCommitResult,
  SmartInputClientContext,
  SmartIntent,
  SmartIntentType,
  SmartUndoToken,
} from '@/lib/smart-input/types';
import type { ActionResponse } from '@/types/action.types';
import type { AssignmentStatus } from '@/types/database.types';

/**
 * Fetches lightweight authenticated context for client inline controls (categories, habits, etc.).
 */
export async function getSmartInputClientContext(): Promise<SmartInputClientContext> {
  const ctx = await fetchSmartInputContext();
  return {
    todayDate: ctx.todayDate,
    categories: ctx.categories,
    habits: ctx.habits,
    projects: ctx.projects,
    assignments: ctx.assignments,
    tasks: ctx.tasks,
  };
}

function deriveNoteTitle(text: string): string {
  const clean = text.trim().replace(/^idea:\s*/i, '').replace(/^note:\s*/i, '').trim();
  if (!clean) return 'Quick Idea';
  if (clean.length <= 72) return clean;
  return `${clean.slice(0, 69).trimEnd()}...`;
}

function revalidateModulePaths(modules: Iterable<SmartIntentType>) {
  try {
    revalidatePath('/dashboard');
    revalidatePath('/');
    for (const m of modules) {
      if (m === 'expense') revalidatePath('/finances');
      else if (m === 'task') revalidatePath('/tasks');
      else if (m === 'assignment') revalidatePath('/assignments');
      else if (m === 'habit_checkin') revalidatePath('/habits');
      else if (m === 'focus_log') {
        revalidatePath('/focus');
        revalidatePath('/tasks');
      } else if (m === 'project') {
        revalidatePath('/projects');
        revalidatePath('/tasks');
      } else if (m === 'idea') {
        revalidatePath('/notes');
      }
    }
  } catch {
    // Graceful outside Next.js request context
  }
}

const MAX_IDEMPOTENCY_CACHE = 500;
const committedIdempotencyKeys = new Set<string>();

function hasCommittedKey(userId: string, key?: string): boolean {
  if (!key) return false;
  return committedIdempotencyKeys.has(`${userId}:${key}`);
}

function recordCommittedKey(userId: string, key?: string): void {
  if (!key) return;
  if (committedIdempotencyKeys.size >= MAX_IDEMPOTENCY_CACHE) {
    const first = committedIdempotencyKeys.values().next().value;
    if (first) committedIdempotencyKeys.delete(first);
  }
  committedIdempotencyKeys.add(`${userId}:${key}`);
}

/**
 * Server Action: Validates and commits all confirmed Smart Input intents
 * strictly through existing module actions, returning Undo tokens for every change.
 */
export async function commitSmartIntents(
  intents: SmartIntent[]
): Promise<SmartCommitResult> {
  if (!Array.isArray(intents) || intents.length === 0) {
    return {
      success: false,
      error: 'No actions to save.',
      savedCount: 0,
      summary: '',
      undoTokens: [],
      affectedModules: [],
    };
  }

  const actionable = intents.filter(
    (item) => item.type !== 'navigate' && item.type !== 'unknown' && item.type !== 'query'
  );
  if (actionable.length === 0) {
    return {
      success: false,
      error: 'No savable items selected.',
      savedCount: 0,
      summary: '',
      undoTokens: [],
      affectedModules: [],
    };
  }

  try {
    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    if (isBypass || !user) {
      return {
        success: false,
        error: DEV_BYPASS_MUTATION_ERROR,
        savedCount: 0,
        summary: '',
        undoTokens: [],
        affectedModules: [],
      };
    }

    const todayStr = getTodayDate();
    const [existingCategories, habitsRes, existingProjects, existingTasks] =
      await Promise.all([
        getCategories().catch(() => []),
        getHabits().catch(() => ({ habits: [] })),
        getProjectsWithMetrics().catch(() => []),
        getTasks().catch(() => []),
      ]);

    const expenseCategories = existingCategories.filter((c) => c.type === 'expense');
    const undoTokens: SmartUndoToken[] = [];
    const affectedModules = new Set<SmartIntentType>();
    const batchKeys = new Set<string>();

    const dedupedActionable = actionable.filter((item) => {
      if (!item.idempotencyKey) return true;
      if (batchKeys.has(item.idempotencyKey) || hasCommittedKey(user.id, item.idempotencyKey)) {
        return false;
      }
      batchKeys.add(item.idempotencyKey);
      return true;
    });

    if (dedupedActionable.length === 0) {
      return {
        success: true,
        savedCount: 0,
        summary: 'Already saved.',
        undoTokens: [],
        affectedModules: [],
      };
    }
    const labels: string[] = [];

    for (const intent of dedupedActionable) {
      // 1. Expense
      if (intent.type === 'expense') {
        const amount = Number(intent.fields.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
          return {
            success: false,
            error: 'Expense amount must be a positive finite number.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        const rawDate = intent.fields.date;
        if (rawDate && !isValidCalendarDate(rawDate)) {
          return {
            success: false,
            error: 'Invalid expense date format.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }
        const date = rawDate || todayStr;

        const categoryName = intent.fields.category?.trim() || 'Other';
        let categoryId: string | null = null;
        let createdNewCategoryId: string | null = null;

        if (intent.fields.categoryId && isValidUuid(intent.fields.categoryId)) {
          const ownedCat = expenseCategories.find(
            (c) => c.id === intent.fields.categoryId
          );
          if (!ownedCat) {
            return {
              success: false,
              error: 'Selected expense category does not belong to your account.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }
          categoryId = ownedCat.id;
        } else {
          const matchedByName = expenseCategories.find(
            (c) => c.name.trim().toLowerCase() === categoryName.toLowerCase()
          );
          if (matchedByName) {
            categoryId = matchedByName.id;
          } else {
            const catRes = await createCategory(categoryName, 'expense');
            if (catRes.success && catRes.data) {
              categoryId = catRes.data.id;
              createdNewCategoryId = catRes.data.id;
              expenseCategories.push(catRes.data);
            }
          }
        }

        const note = intent.fields.note?.trim() || categoryName;
        const fd = new FormData();
        fd.append('amount', String(Number(amount.toFixed(2))));
        fd.append('type', 'expense');
        fd.append('description', note.slice(0, 255));
        fd.append('date', date);
        if (categoryId) fd.append('categoryId', categoryId);

        const res = await createTransaction(null, fd);
        if (!res.success || !res.data?.id) {
          return {
            success: false,
            error: res.error || 'Failed to save expense.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        undoTokens.push({
          type: 'expense',
          entityId: res.data.id,
          secondaryId: createdNewCategoryId,
        });
        affectedModules.add('expense');
        labels.push(`₹${Math.round(amount).toLocaleString('en-IN')} ${categoryName}`);
      }

      // 2. Task ("Today" list)
      else if (intent.type === 'task') {
        const title = intent.fields.title?.trim() || '';
        if (!title) {
          return {
            success: false,
            error: 'Task title is required.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        const rawDate = intent.fields.date;
        if (rawDate && !isValidCalendarDate(rawDate)) {
          return {
            success: false,
            error: 'Invalid task date.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        const rawEstimate = intent.fields.estimated_minutes;
        if (rawEstimate !== undefined && rawEstimate !== null) {
          const parsedEst = estimatedMinutesSchema.safeParse(rawEstimate);
          if (!parsedEst.success) {
            return {
              success: false,
              error: 'Invalid estimated duration.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }
        }

        const normalizedTime = normalizeTimeString(intent.fields.time);
        const fd = new FormData();
        fd.append('title', title.slice(0, 255));
        if (rawDate) fd.append('dueDate', rawDate);
        fd.append('priority', '2');
        if (normalizedTime) {
          fd.append('description', `Scheduled time: ${normalizedTime}`);
        }
        if (typeof rawEstimate === 'number') {
          fd.append('estimated_minutes', String(rawEstimate));
        }

        const res = await createTask(null, fd);
        if (!res.success || !res.data?.id) {
          return {
            success: false,
            error: res.error || 'Failed to create task.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        undoTokens.push({ type: 'task', entityId: res.data.id });
        affectedModules.add('task');
        labels.push(title);
      }

      // 3. Assignment (create or update matchedId)
      else if (intent.type === 'assignment') {
        const title = intent.fields.title?.trim() || '';
        const dueDate = intent.fields.dueDate?.trim() || intent.fields.date?.trim() || null;
        if (dueDate && !isValidCalendarDate(dueDate)) {
          return {
            success: false,
            error: 'Invalid assignment due date.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        const rawEstimate = intent.fields.estimated_minutes;
        if (rawEstimate !== undefined && rawEstimate !== null) {
          const parsedEst = estimatedMinutesSchema.safeParse(rawEstimate);
          if (!parsedEst.success) {
            return {
              success: false,
              error: 'Invalid estimated duration.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }
        }

        if (intent.matchedId) {
          if (!isValidUuid(intent.matchedId)) {
            return {
              success: false,
              error: 'Invalid matched assignment ID.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }

          const { data: existing, error: fetchErr } = await supabase
            .from('assignments')
            .select('id, title, subject, due_date, status')
            .eq('id', intent.matchedId)
            .eq('user_id', user.id)
            .maybeSingle();

          if (fetchErr || !existing) {
            return {
              success: false,
              error: 'Matched assignment not found or access denied.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }

          const res = await updateAssignment(existing.id, {
            title: title || existing.title,
            subject: intent.fields.course?.trim() || existing.subject,
            due_date: dueDate ?? existing.due_date,
            ...(typeof rawEstimate === 'number' ? { estimated_minutes: rawEstimate } : {}),
          });
          if (!res.success) {
            return {
              success: false,
              error: res.error || 'Failed to update assignment.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }

          undoTokens.push({
            type: 'assignment_update',
            entityId: existing.id,
            previousData: {
              title: existing.title,
              subject: existing.subject,
              due_date: existing.due_date,
              status: existing.status as AssignmentStatus,
            },
          });
          affectedModules.add('assignment');
          labels.push(title || existing.title);
        } else {
          if (!title) {
            return {
              success: false,
              error: 'Assignment title is required.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }
          if (!dueDate) {
            return {
              success: false,
              error: 'Assignment due date is required.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }

          const res = await createAssignment({
            title: title.slice(0, 200),
            subject: (intent.fields.course?.trim() || 'General').slice(0, 100),
            due_date: dueDate,
            status: 'not_started',
            ...(typeof rawEstimate === 'number' ? { estimated_minutes: rawEstimate } : {}),
          });
          if (!res.success || !res.data?.id) {
            return {
              success: false,
              error: res.error || 'Failed to create assignment.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }

          undoTokens.push({
            type: 'assignment_create',
            entityId: res.data.id,
          });
          affectedModules.add('assignment');
          labels.push(title);
        }
      }

      // 4. Habit Check-in
      else if (intent.type === 'habit_checkin') {
        const date = intent.fields.date?.trim() || todayStr;
        if (!isValidCalendarDate(date)) {
          return {
            success: false,
            error: 'Invalid habit check-in date.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        const habitName = intent.fields.habit?.trim() || '';
        let habitId: string | null = null;
        let isNewHabit = false;

        if (intent.matchedId) {
          if (!isValidUuid(intent.matchedId)) {
            return {
              success: false,
              error: 'Invalid matched habit ID.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }
          const owned = habitsRes.habits.find((h) => h.id === intent.matchedId);
          if (!owned) {
            return {
              success: false,
              error: 'Matched habit not found for your account.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }
          habitId = owned.id;
        } else if (habitName) {
          const matchedByTitle = habitsRes.habits.find(
            (h) => h.title.trim().toLowerCase() === habitName.toLowerCase()
          );
          if (matchedByTitle) {
            habitId = matchedByTitle.id;
          } else {
            const fd = new FormData();
            fd.append('title', habitName.slice(0, 100));
            const createdHabit = await createHabit(null, fd);
            if (!createdHabit.success || !createdHabit.data?.id) {
              return {
                success: false,
                error: createdHabit.error || 'Failed to create habit.',
                savedCount: undoTokens.length,
                summary: '',
                undoTokens,
                affectedModules: Array.from(affectedModules),
              };
            }
            habitId = createdHabit.data.id;
            isNewHabit = true;
          }
        }

        if (!habitId) {
          return {
            success: false,
            error: 'Habit name is required.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        const { data: existingLog } = await supabase
          .from('habit_logs')
          .select('id, is_completed')
          .eq('habit_id', habitId)
          .eq('date', date)
          .eq('user_id', user.id)
          .maybeSingle();

        if (!existingLog?.is_completed) {
          const toggleRes = await toggleHabitLog(habitId, date);
          if (!toggleRes.success) {
            return {
              success: false,
              error: toggleRes.error || 'Failed to check in habit.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }
        }

        undoTokens.push({
          type: isNewHabit ? 'habit_create' : 'habit_toggle',
          entityId: habitId,
          secondaryId: date,
          previousData: { changed: !existingLog?.is_completed },
        });
        affectedModules.add('habit_checkin');
        labels.push(habitName || 'Habit');
      }

      // 5. Focus Session Log
      else if (intent.type === 'focus_log') {
        const minutes = Math.round(Number(intent.fields.minutes));
        if (!Number.isFinite(minutes) || minutes < 1 || minutes > 720) {
          return {
            success: false,
            error: 'Focus duration must be between 1 and 720 minutes.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        const date = intent.fields.date?.trim() || todayStr;
        if (!isValidCalendarDate(date)) {
          return {
            success: false,
            error: 'Invalid focus session date.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        const durationSeconds = minutes * 60;
        let endedAt: string;
        let startedAt: string;

        if (date < todayStr) {
          // Past date: place mid-day IST so getFocusSessionDay maps strictly to that IST day
          const baseStartMs = Date.parse(`${date}T09:00:00+05:30`);
          startedAt = new Date(baseStartMs).toISOString();
          endedAt = new Date(baseStartMs + durationSeconds * 1000).toISOString();
        } else {
          const nowMs = Date.now();
          endedAt = new Date(nowMs).toISOString();
          startedAt = new Date(nowMs - durationSeconds * 1000).toISOString();
        }

        let matchedTaskId: string | null = null;
        let matchedProjectId: string | null = null;
        const label = intent.fields.label?.trim()?.toLowerCase();
        if (label) {
          const matchedTask = existingTasks.find((t) =>
            t.title.toLowerCase().includes(label)
          );
          if (matchedTask) {
            matchedTaskId = matchedTask.id;
            matchedProjectId = matchedTask.project_id ?? null;
          } else {
            const matchedProj = existingProjects.find((p) =>
              p.title.toLowerCase().includes(label)
            );
            if (matchedProj) matchedProjectId = matchedProj.id;
          }
        }

        const clientSessionId = randomUUID();
        const focusRes = await logFocusSession({
          durationSeconds,
          clientSessionId,
          mode: minutes >= 90 ? 'deep-work' : 'pomodoro',
          startedAt,
          endedAt,
          taskId: matchedTaskId,
          projectId: matchedProjectId,
          isManualLog: true,
        });

        if (!focusRes.success) {
          return {
            success: false,
            error: focusRes.error || focusRes.message || 'Failed to log focus session.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        undoTokens.push({
          type: 'focus_log',
          entityId: clientSessionId,
        });
        affectedModules.add('focus_log');
        labels.push(`${minutes}m focus`);
      }

      // 6. Project (create or update matchedId)
      else if (intent.type === 'project') {
        const name = intent.fields.name?.trim() || '';
        if (!name) {
          return {
            success: false,
            error: 'Project name is required.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        if (intent.matchedId) {
          if (!isValidUuid(intent.matchedId)) {
            return {
              success: false,
              error: 'Invalid matched project ID.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }

          const { data: existing, error: fetchErr } = await supabase
            .from('projects')
            .select('id, title, description')
            .eq('id', intent.matchedId)
            .eq('user_id', user.id)
            .maybeSingle();

          if (fetchErr || !existing) {
            return {
              success: false,
              error: 'Matched project not found or access denied.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }

          const res = await updateProject(existing.id, {
            title: name.slice(0, 120),
            ...(intent.fields.description ? { description: intent.fields.description } : {}),
          });
          if (!res.success) {
            return {
              success: false,
              error: res.error || 'Failed to update project.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }

          undoTokens.push({
            type: 'project_update',
            entityId: existing.id,
            previousData: {
              title: existing.title,
              description: existing.description,
            },
          });
          affectedModules.add('project');
          labels.push(name);
        } else {
          const fd = new FormData();
          fd.append('title', name.slice(0, 120));
          fd.append('status', 'active');
          fd.append('priority', '2');
          fd.append('budget', '0');
          if (intent.fields.description) {
            fd.append('description', intent.fields.description);
          }

          const res = await createProject(null, fd);
          if (!res.success || !res.data?.id) {
            return {
              success: false,
              error: res.error || 'Failed to create project.',
              savedCount: undoTokens.length,
              summary: '',
              undoTokens,
              affectedModules: Array.from(affectedModules),
            };
          }

          undoTokens.push({
            type: 'project_create',
            entityId: res.data.id,
          });
          affectedModules.add('project');
          labels.push(name);
        }
      }

      // 7. Idea / Note
      else if (intent.type === 'idea') {
        const text = intent.fields.text?.trim() || '';
        if (!text) {
          return {
            success: false,
            error: 'Idea text is required.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        const tag = intent.fields.note?.trim() || 'idea';
        const fd = new FormData();
        fd.append('title', deriveNoteTitle(text));
        fd.append('content', text);
        fd.append('tags', tag);

        const res = await createNote(null, fd);
        if (!res.success || !res.data?.id) {
          return {
            success: false,
            error: res.error || 'Failed to save note.',
            savedCount: undoTokens.length,
            summary: '',
            undoTokens,
            affectedModules: Array.from(affectedModules),
          };
        }

        undoTokens.push({
          type: 'idea',
          entityId: res.data.id,
        });
        affectedModules.add('idea');
        labels.push(deriveNoteTitle(text));
      }

      recordCommittedKey(user.id, intent.idempotencyKey);
    }

    for (const item of dedupedActionable) {
      recordCommittedKey(user.id, item.idempotencyKey);
    }

    revalidateModulePaths(affectedModules);

    return {
      success: true,
      savedCount: undoTokens.length,
      summary: labels.join(', '),
      undoTokens,
      affectedModules: Array.from(affectedModules),
    };
  } catch (err) {
    return {
      success: false,
      error: formatErrorMessage(err),
      savedCount: 0,
      summary: '',
      undoTokens: [],
      affectedModules: [],
    };
  }
}

/**
 * Reverses every action committed by a single Smart Input confirmation.
 */
export async function undoSmartIntents(
  undoTokens: SmartUndoToken[]
): Promise<ActionResponse<{ undoneCount: number; affectedModules: SmartIntentType[] }>> {
  if (!Array.isArray(undoTokens) || undoTokens.length === 0) {
    return { success: false, error: 'Nothing to undo.' };
  }

  try {
    const supabase = await createClient();
    const { user, isBypass } = await getAuthenticatedUser(supabase);
    if (isBypass || !user) {
      return { success: false, error: DEV_BYPASS_MUTATION_ERROR };
    }

    let undoneCount = 0;
    const affectedModules = new Set<SmartIntentType>();

    for (const token of [...undoTokens].reverse()) {
      if (token.type === 'expense') {
        const res = await deleteTransaction(token.entityId);
        if (res.success) undoneCount++;
        if (token.secondaryId && isValidUuid(token.secondaryId)) {
          const { count } = await supabase
            .from('transactions')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('category_id', token.secondaryId);
          if ((count ?? 0) === 0) {
            await supabase
              .from('categories')
              .delete()
              .eq('id', token.secondaryId)
              .eq('user_id', user.id);
          }
        }
        affectedModules.add('expense');
      } else if (token.type === 'task') {
        const res = await deleteTask(token.entityId);
        if (res.success) undoneCount++;
        affectedModules.add('task');
      } else if (token.type === 'assignment_create') {
        const res = await deleteAssignment(token.entityId);
        if (res.success) undoneCount++;
        affectedModules.add('assignment');
      } else if (token.type === 'assignment_update' && token.previousData) {
        const res = await updateAssignment(token.entityId, {
          title: token.previousData.title as string | undefined,
          subject: token.previousData.subject as string | undefined,
          due_date: (token.previousData.due_date as string | null | undefined) ?? null,
        });
        if (res.success) undoneCount++;
        affectedModules.add('assignment');
      } else if (token.type === 'habit_toggle') {
        if (token.previousData?.changed) {
          const res = await toggleHabitLog(
            token.entityId,
            token.secondaryId || undefined
          );
          if (res.success) undoneCount++;
        } else {
          undoneCount++;
        }
        affectedModules.add('habit_checkin');
      } else if (token.type === 'habit_create') {
        const res = await deleteHabit(token.entityId);
        if (res.success) undoneCount++;
        affectedModules.add('habit_checkin');
      } else if (token.type === 'focus_log') {
        const res = await deleteFocusSession(token.entityId);
        if (res.success) undoneCount++;
        affectedModules.add('focus_log');
      } else if (token.type === 'project_create') {
        const res = await deleteProject(token.entityId);
        if (res.success) undoneCount++;
        affectedModules.add('project');
      } else if (token.type === 'project_update' && token.previousData) {
        const res = await updateProject(token.entityId, {
          title: token.previousData.title as string | undefined,
          description: (token.previousData.description as string | null | undefined) ?? null,
        });
        if (res.success) undoneCount++;
        affectedModules.add('project');
      } else if (token.type === 'idea') {
        const res = await deleteNote(token.entityId);
        if (res.success) undoneCount++;
        affectedModules.add('idea');
      }
    }

    revalidateModulePaths(affectedModules);

    return {
      success: true,
      data: {
        undoneCount,
        affectedModules: Array.from(affectedModules),
      },
    };
  } catch (err) {
    return { success: false, error: formatErrorMessage(err) };
  }
}
