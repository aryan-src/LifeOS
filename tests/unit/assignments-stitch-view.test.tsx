import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { AssignmentsView } from '@/components/assignments/assignments-view';
import type { AssignmentWithProject } from '@/lib/actions/assignments';

describe('Assignments Stitch Rebuild Suite', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-16T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const mockAssignments: AssignmentWithProject[] = [
    {
      id: 'a1',
      user_id: 'user-1',
      subject: 'CS 201',
      title: 'Data Structures Lab 4',
      due_date: '2026-11-20T23:59:00Z',
      status: 'in_progress',
      project_id: null,
      marks_achieved: null,
      total_marks: 100,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      project: null,
    },
    {
      id: 'a2',
      user_id: 'user-1',
      subject: 'MATH 220',
      title: 'Calculus Review Problem Set',
      due_date: '2026-12-15T23:59:00Z',
      status: 'not_started',
      project_id: null,
      marks_achieved: null,
      total_marks: 50,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      project: null,
    },
  ];

  it('renders Stitch Playfair page title, slim summary strip, filter bar, and Bento Today / Upcoming / Overdue cards', () => {
    const html = renderToString(
      <AssignmentsView initialAssignments={mockAssignments} projects={[]} />
    );

    // Page title & header CTA
    expect(html).toContain('font-serif text-page-title');
    expect(html).toContain('Assignments');
    expect(html).toContain('New assignment');

    // View switcher tabs with NavHeader mix-blend sliding cursor container
    expect(html).toContain('data-purpose="assignments-view-tablist"');
    expect(html).toContain('data-purpose="assignments-view-tab-active"');
    expect(html).toContain('mix-blend-difference');
    expect(html).toContain('Due date');
    expect(html).toContain('Course');
    expect(html).toContain('Board');
    expect(html).toContain('List');

    // Slim summary stat strip
    expect(html).toContain('data-purpose="assignments-summary-strip"');
    expect(html).toContain('due this week');
    expect(html).toContain('All caught up');

    // Filter bar
    expect(html).toContain('data-purpose="assignments-filter-bar"');
    expect(html).toContain('Search assignments by title, course code, or tag...');
    expect(html).toContain('All Subjects');
    expect(html).toContain('All Priorities');
    expect(html).toContain('All Statuses');
    expect(html).toContain('Sort: Due Date (Earliest)');

    // Bento 3 cards
    expect(html).toContain('data-purpose="assignments-bento-layout"');
    expect(html).toContain("Today&#x27;s");
    expect(html).toContain('Upcoming');
    expect(html).toContain('Overdue');
    expect(html).toContain('No overdue assignments');

    // Preserves assignment title and subject badge in Upcoming
    expect(html).toContain('Data Structures Lab 4');
    expect(html).toContain('CS 201');

    // Contains no <tr> outside a <table>
    const nonTableHtml = html.replace(/<table[\s\S]*?<\/table>/gi, '');
    expect(nonTableHtml).not.toContain('<tr');
  });

  it('correctly handles overdue dates in Asia/Kolkata inside Overdue bento block without disagreeing with Next summary', () => {
    vi.setSystemTime(new Date('2026-11-22T12:00:00Z'));

    const singleFixture: AssignmentWithProject[] = [
      {
        id: 'a1',
        user_id: 'user-1',
        subject: 'CS 201',
        title: 'Data Structures Lab 4',
        due_date: '2026-11-20T23:59:00Z',
        status: 'in_progress',
        project_id: null,
        marks_achieved: null,
        total_marks: 100,
        created_at: '2026-11-01T00:00:00Z',
        updated_at: '2026-11-01T00:00:00Z',
        project: null,
      },
    ];

    const html = renderToString(
      <AssignmentsView
        initialAssignments={singleFixture}
        projects={[]}
        userTimezone="Asia/Kolkata"
      />
    );

    // Overdue row renders local date Nov 21, NOT UTC Nov 20
    expect(html).toContain('Nov 21');
    expect(html).toContain('(Overdue)');
    expect(html).not.toContain('Nov 20');

    // Summary strip Next shows nothing coming up & 1 overdue badge
    expect(html).toContain('nothing coming up');
    expect(html).toContain('1 overdue');

    // Valid non-table HTML
    const nonTableHtml = html.replace(/<table[\s\S]*?<\/table>/gi, '');
    expect(nonTableHtml).not.toContain('<tr');
  });
});
