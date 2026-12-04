import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { ProjectsViewClient } from '@/components/projects/projects-view-client';
import { ProjectsBoardView } from '@/components/projects/views/projects-board-view';
import { ProjectsListView } from '@/components/projects/views/projects-list-view';
import { ProjectsTimelineView } from '@/components/projects/views/projects-timeline-view';
import {
  getDaysRemaining,
  getBoardDeadlineBadge,
} from '@/components/projects/project-helpers';
import type { ProjectWithMetrics } from '@/lib/actions/projects';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => ({
    get: () => null,
  }),
}));

const mockProjects: ProjectWithMetrics[] = [
  {
    id: 'proj-1',
    user_id: 'usr-1',
    title: 'HandTracker',
    slug: 'handtracker',
    description: 'A program to control/use macbooks via hand gestures in air',
    status: 'backlog',
    priority: 2,
    start_date: null,
    target_date: null,
    budget: 0,
    created_at: '2026-10-01T10:00:00Z',
    updated_at: '2026-10-01T10:00:00Z',
    total_tasks: 0,
    completed_tasks: 0,
    completion_percentage: 0,
    total_spend: 0,
  },
  {
    id: 'proj-2',
    user_id: 'usr-1',
    title: 'LifeOS',
    slug: 'lifeos',
    description: 'An effort to facilitate all the necessary trackers a student or engineer needs',
    status: 'active',
    priority: 3,
    start_date: '2026-10-20',
    target_date: '2026-12-18',
    budget: 5000,
    created_at: '2026-10-20T10:00:00Z',
    updated_at: '2026-10-20T10:00:00Z',
    total_tasks: 2,
    completed_tasks: 1,
    completion_percentage: 50,
    total_spend: 1200,
  },
  {
    id: 'proj-3',
    user_id: 'usr-1',
    title: 'SnapGuide',
    slug: 'snapguide',
    description: 'A website from which anyone can learn to click good photos from phone',
    status: 'paused',
    priority: 2,
    start_date: '2026-11-01',
    target_date: '2026-11-26',
    budget: 2000,
    created_at: '2026-11-01T10:00:00Z',
    updated_at: '2026-11-01T10:00:00Z',
    total_tasks: 0,
    completed_tasks: 0,
    completion_percentage: 0,
    total_spend: 2500,
  },
  {
    id: 'proj-4',
    user_id: 'usr-1',
    title: 'HTML Academy',
    slug: 'html-academy',
    description: 'A website created to make boring HTML notes into an interactive game',
    status: 'completed',
    priority: 2,
    start_date: '2026-10-01',
    target_date: '2026-10-28',
    budget: 1000,
    created_at: '2026-10-01T10:00:00Z',
    updated_at: '2026-10-28T10:00:00Z',
    total_tasks: 4,
    completed_tasks: 4,
    completion_percentage: 100,
    total_spend: 800,
  },
];

describe('Projects Module Multi-View Suite', () => {
  describe('getDaysRemaining & getBoardDeadlineBadge Utilities', () => {
    it('returns "No deadline" when target date is null', () => {
      const res = getDaysRemaining(null);
      expect(res.days).toBeNull();
      expect(res.label).toBe('No deadline');

      const badge = getBoardDeadlineBadge(null);
      expect(badge.label).toBe('No deadline');
      expect(badge.pillClass).toBe('projects-badge-neutral');
    });

    it('handles future and overdue target dates correctly', () => {
      const futureRes = getDaysRemaining('2099-12-31');
      expect(futureRes.days).toBeGreaterThan(0);
      expect(futureRes.label).toContain('left');

      const pastRes = getDaysRemaining('2000-01-01');
      expect(pastRes.days).toBeLessThan(0);
      expect(pastRes.label).toContain('Overdue');

      const boardFuture = getBoardDeadlineBadge('2099-12-05');
      expect(boardFuture.label).toContain('Due Dec 5');
      expect(boardFuture.pillClass).toBe('projects-badge-teal');

      const boardPast = getBoardDeadlineBadge('2000-01-01');
      expect(boardPast.label).toContain('Overdue by');
      expect(boardPast.pillClass).toBe('projects-badge-red');
    });
  });

  describe('ProjectsViewClient Orchestrator', () => {
    it('renders header with Projects title and New Project pill CTA only', () => {
      const html = renderToString(
        <ProjectsViewClient initialProjects={mockProjects} initialView="board" />
      );

      expect(html).toContain('Projects');
      expect(html).toContain('data-purpose="projects-header"');
      expect(html).toContain('data-purpose="projects-new-btn"');
      expect(html).toContain('New Project');
      // Header no longer contains the segmented view switcher or old removed labels
      expect(html).not.toContain('Active Workstreams');
      expect(html).not.toContain('Overall Velocity');
      expect(html).not.toContain('Completed / Q4');
      expect(html).not.toContain('Stalled Items');
    });

    it('renders top 4 KPI cards matching new labels and badges', () => {
      const html = renderToString(
        <ProjectsViewClient initialProjects={mockProjects} initialView="board" />
      );

      expect(html).toContain('ACTIVE PROJECTS');
      expect(html).toContain('In Progress');
      expect(html).toContain('OVERALL PROGRESS');
      expect(html).toContain('38%');
      expect(html).toContain('Average done');
      expect(html).toContain('COMPLETED');
      expect(html).toContain('Finished');
      expect(html).toContain('PAUSED PROJECTS');
      expect(html).toContain('On hold');
    });

    it('handles empty projects list with divide-by-zero protection', () => {
      const html = renderToString(
        <ProjectsViewClient initialProjects={[]} initialView="board" />
      );

      expect(html).toContain('0%');
      expect(html).not.toContain('NaN');
    });

    it('renders filter bar with priority dropdown, search pill, and icon-only view switcher', () => {
      const html = renderToString(
        <ProjectsViewClient initialProjects={mockProjects} initialView="board" />
      );

      expect(html).toContain('data-purpose="projects-filter-bar"');
      expect(html).toContain('All Priorities');
      expect(html).toContain('Search projects, tags...');
      expect(html).toContain('role="tablist"');
      expect(html).toContain('aria-label="Project views"');
      expect(html).toContain('aria-label="Board View"');
      expect(html).toContain('aria-label="List View"');
      expect(html).toContain('aria-label="Timeline"');

      // Removed legacy filter controls
      expect(html).not.toContain('All Statuses');
      expect(html).not.toContain('projects displayed');
    });
  });

  describe('ProjectsBoardView (Unified 4-Column Kanban)', () => {
    it('renders unified Kanban header bar and 4 equal columns', () => {
      const html = renderToString(
        <ProjectsBoardView
          projects={mockProjects}
          onStatusChange={vi.fn()}
          onDelete={vi.fn()}
          onEdit={vi.fn()}
          onNewProject={vi.fn()}
        />
      );

      expect(html).toContain('data-purpose="projects-kanban-board"');
      expect(html).toContain('data-purpose="projects-kanban-header"');
      expect(html).toContain('data-purpose="projects-kanban-body"');
      expect(html).toContain('data-purpose="projects-kanban-column"');
      expect(html).toContain('Backlog');
      expect(html).toContain('Active');
      expect(html).toContain('Paused');
      expect(html).toContain('Completed');

      // Project cards & simplified metadata
      expect(html).toContain('HandTracker');
      expect(html).toContain('LifeOS');
      expect(html).toContain('SnapGuide');
      expect(html).toContain('HTML Academy');
      expect(html).toContain('#handtracker');
      expect(html).toContain('#lifeos');
      expect(html).toContain('50%');
      expect(html).toContain('P2');
      expect(html).toContain('P3');
    });

    it('renders dashed empty state with Add project button when a column has no cards', () => {
      const html = renderToString(
        <ProjectsBoardView
          projects={[mockProjects[0]]}
          onStatusChange={vi.fn()}
          onDelete={vi.fn()}
          onEdit={vi.fn()}
          onNewProject={vi.fn()}
        />
      );

      expect(html).toContain('data-purpose="projects-empty-column-card"');
      expect(html).toContain('No cards yet');
      expect(html).toContain('+ Add project');
    });
  });

  describe('ProjectsListView (High-Density Table)', () => {
    it('renders table columns and project metadata', () => {
      const html = renderToString(
        <ProjectsListView
          projects={mockProjects}
          onStatusChange={vi.fn()}
          onDelete={vi.fn()}
          onEdit={vi.fn()}
          onNewProject={vi.fn()}
        />
      );

      expect(html).toContain('Project &amp; Description');
      expect(html).toContain('Status');
      expect(html).toContain('Task Completion');
      expect(html).toContain('Budget Burn');
      expect(html).toContain('Target Date');
      expect(html).toContain('Priority');
      expect(html).toContain('Actions');

      expect(html).toContain('Backlog');
      expect(html).toContain('Active');
      expect(html).toContain('Paused');
      expect(html).toContain('Completed');
      expect(html).toContain('href="/notes?project=proj-2"');
    });

    it('renders divide-by-zero safe task counts (0/0 tasks)', () => {
      const html = renderToString(
        <ProjectsListView
          projects={mockProjects}
          onStatusChange={vi.fn()}
          onDelete={vi.fn()}
          onEdit={vi.fn()}
          onNewProject={vi.fn()}
        />
      );

      expect(html).toContain('0/0 tasks');
      expect(html).not.toContain('NaN%');
    });
  });

  describe('ProjectsTimelineView (Roadmap / Gantt)', () => {
    it('renders quarter navigator, granularity tabs, and project milestone bars', () => {
      const html = renderToString(
        <ProjectsTimelineView
          projects={mockProjects}
          onStatusChange={vi.fn()}
          onDelete={vi.fn()}
          onEdit={vi.fn()}
          onNewProject={vi.fn()}
        />
      );

      expect(html).toContain('Months');
      expect(html).toContain('Weeks');
      expect(html).toContain('Days');
      expect(html).toContain('Today');
      expect(html).toContain('Projects &amp; Deliverables');

      expect(html).toContain('LifeOS');
      expect(html).toContain('HTML Academy');
      expect(html).toContain('SnapGuide');
      expect(html).toContain('HandTracker');
    });

    it('renders empty state when filtered project list is empty', () => {
      const html = renderToString(
        <ProjectsTimelineView
          projects={[]}
          onStatusChange={vi.fn()}
          onDelete={vi.fn()}
          onEdit={vi.fn()}
          onNewProject={vi.fn()}
        />
      );

      expect(html).toContain('No projects found');
      expect(html).toContain('New Project');
    });
  });
});
