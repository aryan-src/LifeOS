import { diffCalendarDays, type PlannerAssignmentInput } from './plan-day';

export type DeadlineRiskLevel = 'overdue' | 'high' | 'medium' | 'low';

export interface DeadlineRiskItem {
  assignmentId: string;
  title: string;
  subject: string;
  dueDate: string;
  daysRemaining: number;
  estimatedMinutes: number;
  availableMinutes: number;
  utilization: number;
  level: DeadlineRiskLevel;
  isAtRisk: boolean;
  isEstimated: boolean;
  reason: string;
}

export interface DeadlineRiskOptions {
  todayDate: string;
  dailyCapacityMinutes?: number;
  defaultAssignmentMinutes?: number;
}

const DEFAULT_DAILY_ASSIGNMENT_CAPACITY_MINUTES = 90;
const DEFAULT_ASSIGNMENT_EFFORT_MINUTES = 60;

/**
 * Evaluates deadline risk per active assignment by comparing remaining effort
 * against available daily study capacity before the due date.
 * Assignments without a due date or already submitted/graded are skipped.
 */
export function assessDeadlineRisks(
  assignments: PlannerAssignmentInput[],
  options: DeadlineRiskOptions
): DeadlineRiskItem[] {
  const dailyCapacity =
    typeof options.dailyCapacityMinutes === 'number' && options.dailyCapacityMinutes > 0
      ? Math.round(options.dailyCapacityMinutes)
      : DEFAULT_DAILY_ASSIGNMENT_CAPACITY_MINUTES;

  const defaultEffort =
    typeof options.defaultAssignmentMinutes === 'number' && options.defaultAssignmentMinutes > 0
      ? Math.round(options.defaultAssignmentMinutes)
      : DEFAULT_ASSIGNMENT_EFFORT_MINUTES;

  const results: DeadlineRiskItem[] = [];

  for (const assignment of assignments) {
    if (assignment.status === 'submitted' || assignment.status === 'graded') {
      continue;
    }
    if (!assignment.due_date) {
      continue;
    }

    const dueDate = assignment.due_date.slice(0, 10);
    const daysRemaining = diffCalendarDays(options.todayDate, dueDate);
    if (daysRemaining === null) {
      continue;
    }

    const hasExplicitEstimate =
      typeof assignment.estimated_minutes === 'number' && assignment.estimated_minutes > 0;
    const rawEstimate = hasExplicitEstimate
      ? Math.round(assignment.estimated_minutes as number)
      : defaultEffort;

    // If already in progress, assume 40% of effort is completed when no remaining field exists.
    const estimatedMinutes =
      assignment.status === 'in_progress'
        ? Math.max(15, Math.round(rawEstimate * 0.6))
        : rawEstimate;

    if (daysRemaining < 0) {
      results.push({
        assignmentId: assignment.id,
        title: assignment.title,
        subject: assignment.subject,
        dueDate,
        daysRemaining,
        estimatedMinutes,
        availableMinutes: 0,
        utilization: 1,
        level: 'overdue',
        isAtRisk: true,
        isEstimated: !hasExplicitEstimate,
        reason: `Overdue by ${Math.abs(daysRemaining)}d`,
      });
      continue;
    }

    const availableMinutes = Math.max(1, daysRemaining + 1) * dailyCapacity;
    const utilization = Number((estimatedMinutes / availableMinutes).toFixed(2));

    let level: DeadlineRiskLevel = 'low';
    if (utilization >= 0.8 || (daysRemaining <= 1 && estimatedMinutes >= 60)) {
      level = 'high';
    } else if (utilization >= 0.45 || daysRemaining <= 2) {
      level = 'medium';
    }

    const isAtRisk = level === 'high';
    const reason =
      level === 'high'
        ? daysRemaining === 0
          ? `Due today (${estimatedMinutes}m left)`
          : `${estimatedMinutes}m needed in ${daysRemaining + 1}d`
        : level === 'medium'
          ? `Tight window (${daysRemaining}d left)`
          : `On track (${daysRemaining}d left)`;

    results.push({
      assignmentId: assignment.id,
      title: assignment.title,
      subject: assignment.subject,
      dueDate,
      daysRemaining,
      estimatedMinutes,
      availableMinutes,
      utilization,
      level,
      isAtRisk,
      isEstimated: !hasExplicitEstimate,
      reason,
    });
  }

  return results.sort((a, b) => a.daysRemaining - b.daysRemaining);
}
