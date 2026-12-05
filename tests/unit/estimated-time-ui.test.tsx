import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { EstimatedTimeField } from '@/components/ui/estimated-time-field';
import { TaskItem } from '@/components/tasks/task-item';
import { TaskCreateInput } from '@/components/tasks/task-create-input';
import { AssignmentModal } from '@/components/assignments/assignment-modal';
import { AssignmentCard } from '@/components/assignments/assignment-card';
import { AssignmentRow } from '@/components/assignments/assignment-row';
import type { TaskWithProject } from '@/lib/actions/tasks';
import type { AssignmentWithProject } from '@/lib/actions/assignments';

describe('Estimated Time UI integration', () => {
  it('renders EstimatedTimeField with 15m, 30m, 1h, 2h quick-pick chips and input', () => {
    const html = renderToString(
      <EstimatedTimeField value={90} onChange={vi.fn()} />
    );
    expect(html).toContain('Estimated time');
    expect(html).toContain('15m');
    expect(html).toContain('30m');
    expect(html).toContain('1h');
    expect(html).toContain('2h');
    expect(html).toContain('value="1h 30m"');
  });

  it('includes Estimated time field inside TaskCreateInput and AssignmentModal', () => {
    const taskInputHtml = renderToString(<TaskCreateInput projects={[]} />);
    expect(taskInputHtml).toContain('Estimated time');
    expect(taskInputHtml).toContain('name="estimated_minutes"');
    expect(taskInputHtml).toContain('15m');
    expect(taskInputHtml).toContain('2h');

    const modalHtml = renderToString(
      <AssignmentModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn(async () => {})}
        projects={[]}
        initialAssignment={{
          id: 'a-1',
          user_id: 'u-1',
          subject: 'CS',
          title: 'Lab Report',
          due_date: '2026-12-10',
          status: 'in_progress',
          project_id: null,
          marks_achieved: null,
          total_marks: null,
          estimated_minutes: 90,
          created_at: '2026-12-01T00:00:00Z',
          updated_at: '2026-12-01T00:00:00Z',
          project: null,
        }}
      />
    );
    expect(modalHtml).toContain('Estimated time');
    expect(modalHtml).toContain('1h 30m');
  });

  it('shows formatted estimate on TaskItem, AssignmentCard, and AssignmentRow only when set', () => {
    const baseTask: TaskWithProject = {
      id: 't-1',
      user_id: 'u-1',
      project_id: null,
      title: 'Write essay',
      description: null,
      is_completed: false,
      in_progress: false,
      due_date: '2026-12-06',
      priority: 2,
      sort_order: 0,
      completed_at: null,
      created_at: '2026-12-05T00:00:00Z',
      updated_at: '2026-12-05T00:00:00Z',
      estimated_minutes: null,
      project: null,
    };

    const taskWithoutEst = renderToString(
      <TaskItem task={baseTask} onToggle={vi.fn()} onDelete={vi.fn()} />
    );
    expect(taskWithoutEst).not.toContain('data-purpose="task-estimate-badge"');

    const taskWithEst = renderToString(
      <TaskItem
        task={{ ...baseTask, estimated_minutes: 180 }}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    expect(taskWithEst).toContain('data-purpose="task-estimate-badge"');
    expect(taskWithEst).toContain('3h');

    const baseAssignment: AssignmentWithProject = {
      id: 'a-1',
      user_id: 'u-1',
      subject: 'CHEM',
      title: 'Titration Lab',
      due_date: '2026-12-10',
      status: 'not_started',
      project_id: null,
      marks_achieved: null,
      total_marks: null,
      estimated_minutes: null,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
      project: null,
    };

    const cardWithoutEst = renderToString(
      <AssignmentCard
        assignment={baseAssignment}
        onStatusChange={vi.fn()}
        onGradeClick={vi.fn()}
        onEditClick={vi.fn()}
        onDeleteClick={vi.fn()}
      />
    );
    expect(cardWithoutEst).not.toContain('data-purpose="assignment-estimate-badge"');

    const cardWithEst = renderToString(
      <AssignmentCard
        assignment={{ ...baseAssignment, estimated_minutes: 90 }}
        onStatusChange={vi.fn()}
        onGradeClick={vi.fn()}
        onEditClick={vi.fn()}
        onDeleteClick={vi.fn()}
      />
    );
    expect(cardWithEst).toContain('data-purpose="assignment-estimate-badge"');
    expect(cardWithEst).toContain('1h 30m');

    const rowWithoutEst = renderToString(
      <table>
        <tbody>
          <AssignmentRow
            assignment={baseAssignment}
            onStatusChange={vi.fn()}
            onGradeClick={vi.fn()}
            onEditClick={vi.fn()}
            onDeleteClick={vi.fn()}
          />
        </tbody>
      </table>
    );
    expect(rowWithoutEst).not.toContain('data-purpose="assignment-estimate-badge"');

    const rowWithEst = renderToString(
      <table>
        <tbody>
          <AssignmentRow
            assignment={{ ...baseAssignment, estimated_minutes: 45 }}
            onStatusChange={vi.fn()}
            onGradeClick={vi.fn()}
            onEditClick={vi.fn()}
            onDeleteClick={vi.fn()}
          />
        </tbody>
      </table>
    );
    expect(rowWithEst).toContain('data-purpose="assignment-estimate-badge"');
    expect(rowWithEst).toContain('45m');
  });
});
