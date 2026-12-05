import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  filterIncompleteTodayTasks,
  toggleExpandedTaskId,
} from '@/components/dashboard/today-card/today-tasks';
import { DaytimeState } from '@/components/dashboard/today-card/daytime-state';
import { MorningState, type TodayTaskItem } from '@/components/dashboard/today-card/morning-state';

const baseChecklist = {
  hasFocusSession: false,
  hasHabitCompleted: false,
  hasExpenseLogged: false,
  completedCount: 0,
  totalRequired: 2,
  isQualified: false,
};

const baseFocusInsight = {
  peakHour: null,
  formattedPeakTime: null,
  totalSessions: 0,
  totalMinutes: 0,
  daysTracked: 0,
  hasEnoughData: false,
  insightText: null,
};

describe('Today Card Uniform Collapsible Rows', () => {
  it('filterIncompleteTodayTasks excludes completed tasks and preserves order', () => {
    const tasks: TodayTaskItem[] = [
      { id: 't1', title: 'Review syllabus', is_completed: false },
      { id: 't2', title: 'Set up monthly allowance', is_completed: true },
      { id: 't3', title: 'Try quick capture', is_completed: true },
      { id: 't4', title: 'Submit DBMS lab', is_completed: false },
    ];

    const filtered = filterIncompleteTodayTasks(tasks);
    expect(filtered.map((t) => t.id)).toEqual(['t1', 't4']);
  });

  it('toggleExpandedTaskId allows at most one expanded row at a time', () => {
    expect(toggleExpandedTaskId(null, 't1')).toBe('t1');
    expect(toggleExpandedTaskId('t1', 't1')).toBeNull();
    expect(toggleExpandedTaskId('t1', 't2')).toBe('t2');
  });

  it('DaytimeState renders all incomplete tasks as collapsed uniform rows with no featured block', () => {
    const tasks: TodayTaskItem[] = [
      {
        id: 't1',
        title: 'Review course syllabus and exam schedule',
        is_completed: false,
        project: { title: 'Academics', slug: 'academics' },
      },
      { id: 't2', title: 'Completed task hidden', is_completed: true },
      { id: 't3', title: 'Finish DBMS worksheet', is_completed: false },
    ];

    const html = renderToString(
      <DaytimeState
        tasks={tasks}
        selectedTaskId="t1"
        checklist={baseChecklist}
        focusInsight={baseFocusInsight}
        onSelectTask={vi.fn()}
        onToggleTask={vi.fn()}
      />
    );

    expect(html).not.toContain('today-featured-block');
    expect(html).not.toContain('Start Focus (');
    expect(html).not.toContain('Completed task hidden');

    expect(html).toContain('Review course syllabus and exam schedule');
    expect(html).toContain('Finish DBMS worksheet');
    expect(html).toContain('Academics');
    expect(html).toContain('aria-label="Mark Review course syllabus and exam schedule complete"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="today-task-panel-t1"');
    expect(html).toContain('data-purpose="today-add-task-btn"');
  });

  it('DaytimeState renders calm empty state when all tasks are completed', () => {
    const html = renderToString(
      <DaytimeState
        tasks={[{ id: 't1', title: 'Done item', is_completed: true }]}
        selectedTaskId={null}
        checklist={baseChecklist}
        focusInsight={baseFocusInsight}
        onSelectTask={vi.fn()}
        onToggleTask={vi.fn()}
      />
    );

    expect(html).toContain('All clear for today.');
    expect(html).not.toContain('Done item');
    expect(html).toContain('data-purpose="today-add-task-btn"');
  });

  it('MorningState also excludes completed tasks and shows All clear for today when all are done', () => {
    const htmlWithMixed = renderToString(
      <MorningState
        tasks={[
          { id: 't1', title: 'Top morning task', is_completed: false },
          { id: 't2', title: 'Completed morning task', is_completed: true },
          { id: 't3', title: 'Second morning task', is_completed: false },
        ]}
        selectedTaskId="t1"
        deadlines48hCount={0}
        pendingHabitsCount={0}
        focusInsight={baseFocusInsight}
        onSelectTask={vi.fn()}
        onToggleTask={vi.fn()}
        onStartDay={vi.fn()}
        onAddTask={vi.fn()}
      />
    );

    expect(htmlWithMixed).toContain('Top morning task');
    expect(htmlWithMixed).toContain('Second morning task');
    expect(htmlWithMixed).not.toContain('Completed morning task');
    expect(htmlWithMixed).not.toContain('line-through');

    const htmlAllDone = renderToString(
      <MorningState
        tasks={[{ id: 't1', title: 'Completed morning task', is_completed: true }]}
        selectedTaskId={null}
        deadlines48hCount={0}
        pendingHabitsCount={0}
        focusInsight={baseFocusInsight}
        onSelectTask={vi.fn()}
        onToggleTask={vi.fn()}
        onStartDay={vi.fn()}
        onAddTask={vi.fn()}
      />
    );
    expect(htmlAllDone).toContain('All clear for today.');
    expect(htmlAllDone).not.toContain('Completed morning task');
  });
});
