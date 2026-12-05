import type { TodayTaskItem } from './morning-state';

/**
 * Returns only incomplete tasks for the Today card list, preserving original order.
 */
export function filterIncompleteTodayTasks<
  T extends Pick<TodayTaskItem, 'is_completed'>,
>(tasks: readonly T[]): T[] {
  return tasks.filter((t) => !t.is_completed);
}

/**
 * Toggles accordion expansion so at most one Today row is expanded at a time.
 */
export function toggleExpandedTaskId(
  currentExpandedId: string | null,
  targetTaskId: string
): string | null {
  return currentExpandedId === targetTaskId ? null : targetTaskId;
}
