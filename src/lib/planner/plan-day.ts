export interface PlannerTaskInput {
  id: string;
  title: string;
  is_completed: boolean;
  in_progress?: boolean;
  due_date: string | null;
  priority: number;
  estimated_minutes?: number | null;
}

export interface PlannerAssignmentInput {
  id: string;
  title: string;
  subject: string;
  due_date: string | null;
  status: string;
  estimated_minutes?: number | null;
}

export interface PlannerFocusSessionInput {
  duration_seconds: number;
  started_at: string;
  ended_at: string;
  mode: string;
}

export interface PlanDayOptions {
  todayDate: string;
  dailyBudgetMinutes?: number;
  defaultTaskMinutes?: number;
  defaultAssignmentMinutes?: number;
}

export interface PlannedItem {
  id: string;
  sourceType: 'task' | 'assignment';
  title: string;
  subtitle?: string;
  dueDate: string | null;
  priority?: number;
  estimatedMinutes: number;
  isEstimated: boolean;
  score: number;
  reason: string;
}

export interface DayPlanResult {
  todayDate: string;
  budgetMinutes: number;
  totalMinutes: number;
  items: PlannedItem[];
  overflowCount: number;
}

const DEFAULT_DAILY_BUDGET_MINUTES = 180;
const MIN_DAILY_BUDGET_MINUTES = 90;
const MAX_DAILY_BUDGET_MINUTES = 360;

/**
 * Computes calendar day difference (target - base) in whole days for YYYY-MM-DD strings.
 */
export function diffCalendarDays(baseDate: string, targetDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(baseDate) || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
    return null;
  }
  const [by, bm, bd] = baseDate.split('-').map(Number);
  const [ty, tm, td] = targetDate.split('-').map(Number);
  const baseMs = Date.UTC(by, bm - 1, bd);
  const targetMs = Date.UTC(ty, tm - 1, td);
  return Math.round((targetMs - baseMs) / (24 * 60 * 60 * 1000));
}

/**
 * Derives a realistic daily focus budget from recent focus sessions.
 * Falls back to 180 minutes when no qualifying sessions exist.
 */
export function deriveDailyBudgetMinutes(focusSessions: PlannerFocusSessionInput[]): number {
  const workSessions = focusSessions.filter(
    (s) => s.duration_seconds > 0 && s.mode !== 'short-break' && s.mode !== 'long-break'
  );
  if (workSessions.length === 0) return DEFAULT_DAILY_BUDGET_MINUTES;

  const byDay = new Map<string, number>();
  for (const session of workSessions) {
    const day = session.started_at.slice(0, 10);
    const mins = Math.round(session.duration_seconds / 60);
    byDay.set(day, (byDay.get(day) ?? 0) + mins);
  }

  const dayCount = byDay.size;
  if (dayCount === 0) return DEFAULT_DAILY_BUDGET_MINUTES;

  const totalMinutes = Array.from(byDay.values()).reduce((sum, m) => sum + m, 0);
  const avgMinutes = Math.round(totalMinutes / dayCount);
  return Math.max(MIN_DAILY_BUDGET_MINUTES, Math.min(MAX_DAILY_BUDGET_MINUTES, avgMinutes));
}

function getDueScoreAndReason(
  todayDate: string,
  dueDate: string | null
): { score: number; reason: string | null } {
  if (!dueDate) return { score: 0, reason: null };
  const diff = diffCalendarDays(todayDate, dueDate.slice(0, 10));
  if (diff === null) return { score: 0, reason: null };
  if (diff < 0) return { score: 100, reason: 'Overdue' };
  if (diff === 0) return { score: 80, reason: 'Due today' };
  if (diff <= 3) return { score: 50, reason: `Due in ${diff}d` };
  if (diff <= 7) return { score: 25, reason: `Due in ${diff}d` };
  return { score: 5, reason: null };
}

/**
 * Deterministically builds a suggested day plan from open tasks, active assignments,
 * and recent focus session capacity.
 */
export function buildDayPlan(
  tasks: PlannerTaskInput[],
  assignments: PlannerAssignmentInput[],
  focusSessions: PlannerFocusSessionInput[],
  options: PlanDayOptions
): DayPlanResult {
  const budgetMinutes =
    typeof options.dailyBudgetMinutes === 'number' && options.dailyBudgetMinutes > 0
      ? Math.round(options.dailyBudgetMinutes)
      : deriveDailyBudgetMinutes(focusSessions);

  const candidates: PlannedItem[] = [];

  for (const task of tasks) {
    if (task.is_completed) continue;

    const hasExplicitEstimate =
      typeof task.estimated_minutes === 'number' && task.estimated_minutes > 0;
    const defaultMins =
      options.defaultTaskMinutes ?? (task.priority >= 4 ? 45 : 30);
    const estimatedMinutes = hasExplicitEstimate
      ? Math.round(task.estimated_minutes as number)
      : defaultMins;

    const dueInfo = getDueScoreAndReason(options.todayDate, task.due_date);
    const priorityScore = Math.max(1, Math.min(4, task.priority || 1)) * 15;
    const progressScore = task.in_progress ? 20 : 0;
    const score = dueInfo.score + priorityScore + progressScore;

    const reasonParts: string[] = [];
    if (dueInfo.reason) reasonParts.push(dueInfo.reason);
    if (task.in_progress) reasonParts.push('In progress');
    else if (task.priority >= 4) reasonParts.push('Urgent');
    else if (task.priority === 3) reasonParts.push('High priority');

    candidates.push({
      id: task.id,
      sourceType: 'task',
      title: task.title,
      dueDate: task.due_date ? task.due_date.slice(0, 10) : null,
      priority: task.priority,
      estimatedMinutes,
      isEstimated: !hasExplicitEstimate,
      score,
      reason: reasonParts.join(' · ') || 'Scheduled task',
    });
  }

  for (const assignment of assignments) {
    if (assignment.status === 'submitted' || assignment.status === 'graded') continue;

    const hasExplicitEstimate =
      typeof assignment.estimated_minutes === 'number' && assignment.estimated_minutes > 0;
    const estimatedMinutes = hasExplicitEstimate
      ? Math.round(assignment.estimated_minutes as number)
      : (options.defaultAssignmentMinutes ?? 60);

    const dueInfo = getDueScoreAndReason(options.todayDate, assignment.due_date);
    const progressScore = assignment.status === 'in_progress' ? 15 : 0;
    const score = dueInfo.score + progressScore + 10;

    const reasonParts: string[] = [];
    if (dueInfo.reason) reasonParts.push(dueInfo.reason);
    if (assignment.status === 'in_progress') reasonParts.push('In progress');

    candidates.push({
      id: assignment.id,
      sourceType: 'assignment',
      title: assignment.title,
      subtitle: assignment.subject,
      dueDate: assignment.due_date ? assignment.due_date.slice(0, 10) : null,
      estimatedMinutes,
      isEstimated: !hasExplicitEstimate,
      score,
      reason: reasonParts.join(' · ') || assignment.subject,
    });
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (a.dueDate && !b.dueDate) return -1;
    if (!a.dueDate && b.dueDate) return 1;
    return a.title.localeCompare(b.title);
  });

  const items: PlannedItem[] = [];
  let totalMinutes = 0;

  for (const item of candidates) {
    if (items.length === 0 || totalMinutes + item.estimatedMinutes <= budgetMinutes) {
      items.push(item);
      totalMinutes += item.estimatedMinutes;
    }
  }

  return {
    todayDate: options.todayDate,
    budgetMinutes,
    totalMinutes,
    items,
    overflowCount: Math.max(0, candidates.length - items.length),
  };
}
