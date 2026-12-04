import { getCategories } from '@/lib/actions/finances';
import { getHabits } from '@/lib/actions/habits';
import { getAssignments } from '@/lib/actions/assignments';
import { getProjectOptions } from '@/lib/actions/projects-options';
import { getTasks } from '@/lib/actions/tasks';
import { APP_TIMEZONE, getTodayDate } from '@/lib/utils/date';
import { addDaysToDateString } from '@/lib/daily-loop/business-logic';
import type { SmartInputClientContext } from './types';

export interface SmartInputPromptContext extends SmartInputClientContext {
  yesterdayDate: string;
  tomorrowDate: string;
  dayAfterTomorrowDate: string;
  weekdayName: string;
  currentTimeIST: string;
}

const MAX_CONTEXT_ITEMS = 50;

/**
 * Resolves current date/time in Asia/Kolkata and loads capped (<= 50) ID+name lists
 * from existing module actions for Gemini intent matching and inline controls.
 */
export async function fetchSmartInputContext(): Promise<SmartInputPromptContext> {
  const now = new Date();
  const todayDate = getTodayDate(now);
  const yesterdayDate = addDaysToDateString(todayDate, -1);
  const tomorrowDate = addDaysToDateString(todayDate, 1);
  const dayAfterTomorrowDate = addDaysToDateString(todayDate, 2);

  const weekdayName = new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIMEZONE,
    weekday: 'long',
  }).format(now);

  const currentTimeIST = new Intl.DateTimeFormat('en-GB', {
    timeZone: APP_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);

  const [categories, habitsRes, assignments, projects, tasks] = await Promise.all([
    getCategories().catch(() => []),
    getHabits().catch(() => ({ habits: [], error: null, isSchemaMissing: false })),
    getAssignments().catch(() => []),
    getProjectOptions().catch(() => []),
    getTasks(todayDate).catch(() => []),
  ]);

  return {
    todayDate,
    yesterdayDate,
    tomorrowDate,
    dayAfterTomorrowDate,
    weekdayName,
    currentTimeIST,
    categories: (categories || [])
      .filter((c) => c.type === 'expense')
      .slice(0, MAX_CONTEXT_ITEMS)
      .map((c) => ({ id: c.id, name: c.name })),
    habits: (habitsRes?.habits || [])
      .slice(0, MAX_CONTEXT_ITEMS)
      .map((h) => ({
        id: h.id,
        name: h.title,
        extra: h.is_completed_today ? 'done_today' : null,
      })),
    assignments: (assignments || [])
      .filter((a) => a.status !== 'graded' && a.status !== 'submitted')
      .slice(0, MAX_CONTEXT_ITEMS)
      .map((a) => ({
        id: a.id,
        name: a.title,
        extra: a.subject || null,
      })),
    projects: (projects || [])
      .slice(0, MAX_CONTEXT_ITEMS)
      .map((p) => ({
        id: p.id,
        name: p.title,
      })),
    tasks: (tasks || [])
      .filter((t) => !t.is_completed)
      .slice(0, MAX_CONTEXT_ITEMS)
      .map((t) => ({
        id: t.id,
        name: t.title,
      })),
  };
}
