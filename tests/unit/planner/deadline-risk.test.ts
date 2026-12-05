import { describe, expect, it } from 'vitest';
import { assessDeadlineRisks } from '@/lib/planner/deadline-risk';
import type { PlannerAssignmentInput } from '@/lib/planner/plan-day';

describe('deadline-risk', () => {
  it('skips submitted/graded assignments and items without due_date', () => {
    const assignments: PlannerAssignmentInput[] = [
      {
        id: 'a1',
        title: 'No due date',
        subject: 'Math',
        due_date: null,
        status: 'pending',
        estimated_minutes: 120,
      },
      {
        id: 'a2',
        title: 'Submitted',
        subject: 'Math',
        due_date: '2026-12-04',
        status: 'submitted',
        estimated_minutes: 120,
      },
    ];

    expect(assessDeadlineRisks(assignments, { todayDate: '2026-12-04' })).toEqual([]);
  });

  it('flags overdue and high-utilization assignments as at risk', () => {
    const assignments: PlannerAssignmentInput[] = [
      {
        id: 'overdue-1',
        title: 'OS Project',
        subject: 'CS401',
        due_date: '2026-12-02',
        status: 'pending',
      },
      {
        id: 'tight-1',
        title: 'Compiler Design',
        subject: 'CS402',
        due_date: '2026-12-05',
        status: 'pending',
        estimated_minutes: 180,
      },
      {
        id: 'safe-1',
        title: 'Ethics Essay',
        subject: 'HS101',
        due_date: '2026-12-14',
        status: 'pending',
        estimated_minutes: 60,
      },
    ];

    const risks = assessDeadlineRisks(assignments, {
      todayDate: '2026-12-04',
      dailyCapacityMinutes: 90,
    });

    expect(risks.map((r) => r.assignmentId)).toEqual(['overdue-1', 'tight-1', 'safe-1']);
    expect(risks[0].level).toBe('overdue');
    expect(risks[0].isAtRisk).toBe(true);
    expect(risks[1].level).toBe('high');
    expect(risks[1].isAtRisk).toBe(true);
    expect(risks[2].level).toBe('low');
    expect(risks[2].isAtRisk).toBe(false);
  });
});
