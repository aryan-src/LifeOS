import { describe, expect, it } from 'vitest';
import {
  buildDayPlan,
  deriveDailyBudgetMinutes,
  diffCalendarDays,
  type PlannerAssignmentInput,
  type PlannerFocusSessionInput,
  type PlannerTaskInput,
} from '@/lib/planner/plan-day';

describe('plan-day', () => {
  it('computes calendar day differences accurately', () => {
    expect(diffCalendarDays('2026-12-04', '2026-12-04')).toBe(0);
    expect(diffCalendarDays('2026-12-04', '2026-12-06')).toBe(2);
    expect(diffCalendarDays('2026-12-04', '2026-12-02')).toBe(-2);
    expect(diffCalendarDays('invalid', '2026-12-04')).toBeNull();
  });

  it('derives daily budget from non-break focus sessions and clamps bounds', () => {
    expect(deriveDailyBudgetMinutes([])).toBe(180);

    const sessions: PlannerFocusSessionInput[] = [
      {
        duration_seconds: 3600,
        started_at: '2026-12-03T10:00:00Z',
        ended_at: '2026-12-03T11:00:00Z',
        mode: 'deep-work',
      },
      {
        duration_seconds: 1800,
        started_at: '2026-12-03T11:30:00Z',
        ended_at: '2026-12-03T12:00:00Z',
        mode: 'pomodoro',
      },
      {
        duration_seconds: 900,
        started_at: '2026-12-03T12:00:00Z',
        ended_at: '2026-12-03T12:15:00Z',
        mode: 'short-break',
      },
    ];
    // 90m on one day
    expect(deriveDailyBudgetMinutes(sessions)).toBe(90);

    const lowSessions: PlannerFocusSessionInput[] = [
      {
        duration_seconds: 600,
        started_at: '2026-12-03T10:00:00Z',
        ended_at: '2026-12-03T10:10:00Z',
        mode: 'pomodoro',
      },
    ];
    expect(deriveDailyBudgetMinutes(lowSessions)).toBe(90);
  });

  it('prioritizes overdue/due-today tasks and assignments within budget', () => {
    const tasks: PlannerTaskInput[] = [
      {
        id: 't1',
        title: 'Low priority backlog',
        is_completed: false,
        due_date: null,
        priority: 1,
      },
      {
        id: 't2',
        title: 'Done task',
        is_completed: true,
        due_date: '2026-12-04',
        priority: 4,
      },
      {
        id: 't3',
        title: 'Submit tax form',
        is_completed: false,
        due_date: '2026-12-04',
        priority: 4,
        estimated_minutes: 45,
      },
      {
        id: 't4',
        title: 'Fix overdue bug',
        is_completed: false,
        due_date: '2026-12-03',
        priority: 3,
      },
    ];

    const assignments: PlannerAssignmentInput[] = [
      {
        id: 'a1',
        title: 'DBMS Lab 4',
        subject: 'CS301',
        due_date: '2026-12-05',
        status: 'in_progress',
        estimated_minutes: 60,
      },
      {
        id: 'a2',
        title: 'Already submitted',
        subject: 'CS302',
        due_date: '2026-12-04',
        status: 'submitted',
      },
    ];

    const plan = buildDayPlan(tasks, assignments, [], {
      todayDate: '2026-12-04',
      dailyBudgetMinutes: 120,
    });

    expect(plan.items.map((i) => i.id)).toEqual(['t4', 't3', 't1']);
    expect(plan.totalMinutes).toBe(105);
    expect(plan.overflowCount).toBe(1);
    expect(plan.items[0].isEstimated).toBe(true);
    expect(plan.items[1].isEstimated).toBe(false);
  });
});
