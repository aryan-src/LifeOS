'use client';

import React, { useState, useOptimistic, useTransition, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import type { ProjectWithMetrics } from '@/lib/actions/projects';
import {
  updateProjectStatus,
  deleteProject,
} from '@/lib/actions/projects';
import type { ProjectStatus } from '@/types/database.types';
import { ProjectsBoardView } from './views/projects-board-view';
import { ProjectsListView } from './views/projects-list-view';
import { ProjectsTimelineView } from './views/projects-timeline-view';
import { ProjectCreateModal } from './project-create-modal';
import { ProjectEditModal } from './project-edit-modal';
import { PageTitle } from '@/components/ui/page-title';
import './projects-viewport.css';
import {
  Columns3,
  List,
  Calendar,
  Plus,
  Search,
  TrendingUp,
  CheckCircle2,
  PauseCircle,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export type ViewMode = 'board' | 'list' | 'timeline';

interface ProjectsViewClientProps {
  initialProjects: ProjectWithMetrics[];
  initialView?: ViewMode;
}

type OptimisticAction =
  | { type: 'move'; projectId: string; newStatus: ProjectStatus }
  | { type: 'edit'; project: Partial<ProjectWithMetrics> & { id: string } }
  | { type: 'delete'; projectId: string }
  | { type: 'add'; project: ProjectWithMetrics };

export function ProjectsViewClient({
  initialProjects,
  initialView = 'board',
}: ProjectsViewClientProps) {
  const searchParams = useSearchParams();

  // Determine active view from searchParams or initialView
  const urlView = searchParams?.get('view') as ViewMode | null;
  const [activeView, setActiveView] = useState<ViewMode>(
    urlView && ['board', 'list', 'timeline'].includes(urlView) ? urlView : initialView
  );

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<number | 'all'>('all');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createDefaultStatus, setCreateDefaultStatus] = useState<ProjectStatus>('active');
  const [editingProject, setEditingProject] = useState<ProjectWithMetrics | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [, startTransition] = useTransition();

  // Optimistic State
  const [optimisticProjects, setOptimisticProjects] = useOptimistic(
    initialProjects,
    (state: ProjectWithMetrics[], action: OptimisticAction) => {
      switch (action.type) {
        case 'move':
          return state.map((p) =>
            p.id === action.projectId ? { ...p, status: action.newStatus } : p
          );
        case 'edit':
          return state.map((p) =>
            p.id === action.project.id ? { ...p, ...action.project } : p
          );
        case 'delete':
          return state.filter((p) => p.id !== action.projectId);
        case 'add':
          return [action.project, ...state];
        default:
          return state;
      }
    }
  );

  // Sync active view with URL query param without full page reload
  const handleViewChange = (view: ViewMode) => {
    setActiveView(view);
    const params = new URLSearchParams(window.location.search);
    params.set('view', view);
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', newUrl);
  };

  // Status Change Handler with optimistic transition
  const handleStatusChange = (projectId: string, newStatus: ProjectStatus) => {
    startTransition(async () => {
      setOptimisticProjects({ type: 'move', projectId, newStatus });
      const res = await updateProjectStatus(projectId, newStatus);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to update status.');
      }
    });
  };

  // Delete Handler with optimistic removal
  const handleDelete = (projectId: string) => {
    if (!confirm('Are you sure you want to delete this project?')) return;
    startTransition(async () => {
      setOptimisticProjects({ type: 'delete', projectId });
      const res = await deleteProject(projectId);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to delete project.');
      }
    });
  };

  // Edit Save Handler
  const handleEditSave = (updated: Partial<ProjectWithMetrics> & { id: string }) => {
    setOptimisticProjects({ type: 'edit', project: updated });
  };

  // Filtered Projects
  const filteredProjects = useMemo(() => {
    return optimisticProjects.filter((p) => {
      if (priorityFilter !== 'all' && p.priority !== priorityFilter) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const titleMatch = p.title?.toLowerCase().includes(query);
        const descMatch = p.description?.toLowerCase().includes(query);
        const slugMatch = p.slug?.toLowerCase().includes(query);
        if (!titleMatch && !descMatch && !slugMatch) return false;
      }

      return true;
    });
  }, [optimisticProjects, priorityFilter, searchQuery]);

  // Overall KPIs calculation (divide-by-zero protected)
  const { activeCount, avgProgress, completedCount, pausedCount } = useMemo(() => {
    const active = optimisticProjects.filter((p) => p.status === 'active').length;
    const completed = optimisticProjects.filter((p) => p.status === 'completed').length;
    const paused = optimisticProjects.filter((p) => p.status === 'paused').length;

    const progress =
      optimisticProjects.length > 0
        ? Math.round(
            optimisticProjects.reduce((acc, p) => acc + (p.completion_percentage || 0), 0) /
              optimisticProjects.length
          )
        : 0;

    return {
      activeCount: active,
      avgProgress: progress,
      completedCount: completed,
      pausedCount: paused,
    };
  }, [optimisticProjects]);

  const tabularNumsStyle: React.CSSProperties = {
    fontVariantNumeric: 'lining-nums tabular-nums',
  };

  return (
    <div
      className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-start font-sans antialiased"
      data-purpose="projects-stage"
    >
      <div
        className="flex w-full flex-1 flex-col px-4 py-3 md:px-6 md:py-4 transition-colors"
        data-purpose="projects-viewport-container"
      >
        <div
          className="flex flex-1 flex-col gap-4 min-w-0 pb-0"
          data-purpose="projects-workspace"
        >
          {/* Page Header Row */}
          <section
            data-purpose="projects-header"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <PageTitle className="!text-[26px] !leading-[32px] lg:!text-[34px] lg:!leading-[42px] !font-bold !tracking-[-0.02em]">
              Projects
            </PageTitle>

            <button
              type="button"
              data-purpose="projects-new-btn"
              onClick={() => {
                setCreateDefaultStatus('active');
                setIsCreateOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full bg-primary text-on-primary font-sans text-[12px] leading-4 font-medium hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 transition-opacity cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Project</span>
            </button>
          </section>

          {/* Top 4 KPI Cards */}
          <section
            aria-label="Project Key Performance Indicators"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch"
          >
            {/* Active Projects */}
            <article
              data-purpose="projects-kpi-card"
              className="bg-surface text-on-surface border border-outline-variant rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] leading-4 tracking-[0.2px] font-medium text-on-surface-variant uppercase">
                  ACTIVE PROJECTS
                </span>
                <span
                  data-purpose="projects-kpi-dot"
                  className="w-2 h-2 rounded-full shrink-0"
                  aria-hidden="true"
                />
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="font-mono text-[26px] leading-8 tracking-[-0.5px] font-bold text-on-surface tabular-nums"
                  style={tabularNumsStyle}
                >
                  {activeCount}
                </span>
                <span className="projects-badge-teal border rounded-lg px-2 py-0.5 font-sans text-[12px] leading-4 font-medium">
                  In Progress
                </span>
              </div>
            </article>

            {/* Overall Progress */}
            <article
              data-purpose="projects-kpi-card"
              className="bg-surface text-on-surface border border-outline-variant rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] leading-4 tracking-[0.2px] font-medium text-on-surface-variant uppercase">
                  OVERALL PROGRESS
                </span>
                <TrendingUp
                  className="w-4 h-4 text-on-surface-variant shrink-0"
                  aria-hidden="true"
                />
              </div>
              <div className="flex items-baseline gap-2">
                <span
                  className="font-mono text-[26px] leading-8 tracking-[-0.5px] font-bold text-on-surface tabular-nums"
                  style={tabularNumsStyle}
                >
                  {`${avgProgress}%`}
                </span>
                <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
                  Average done
                </span>
              </div>
            </article>

            {/* Completed */}
            <article
              data-purpose="projects-kpi-card"
              className="bg-surface text-on-surface border border-outline-variant rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] leading-4 tracking-[0.2px] font-medium text-on-surface-variant uppercase">
                  COMPLETED
                </span>
                <CheckCircle2
                  data-purpose="projects-kpi-check"
                  className="w-4 h-4 shrink-0"
                  aria-hidden="true"
                />
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="font-mono text-[26px] leading-8 tracking-[-0.5px] font-bold text-on-surface tabular-nums"
                  style={tabularNumsStyle}
                >
                  {completedCount}
                </span>
                <span className="projects-badge-teal border rounded-lg px-2 py-0.5 font-sans text-[12px] leading-4 font-medium">
                  Finished
                </span>
              </div>
            </article>

            {/* Paused Projects */}
            <article
              data-purpose="projects-kpi-card"
              className="bg-surface text-on-surface border border-outline-variant rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] leading-4 tracking-[0.2px] font-medium text-on-surface-variant uppercase">
                  PAUSED PROJECTS
                </span>
                <PauseCircle
                  data-purpose="projects-kpi-pause"
                  className="w-4 h-4 shrink-0"
                  aria-hidden="true"
                />
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="font-mono text-[26px] leading-8 tracking-[-0.5px] font-bold text-on-surface tabular-nums"
                  style={tabularNumsStyle}
                >
                  {pausedCount}
                </span>
                <span className="projects-badge-neutral border rounded-lg px-2 py-0.5 font-sans text-[12px] leading-4 font-medium">
                  On hold
                </span>
              </div>
            </article>
          </section>

          {/* Filter Bar */}
          <section
            aria-label="Filter and search ribbon"
            data-purpose="projects-filter-bar"
            className="bg-surface border border-outline-variant rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm"
          >
            {/* Priority Dropdown Pill */}
            <div className="relative inline-flex items-center shrink-0">
              <select
                aria-label="Filter by Priority"
                data-purpose="projects-priority-select"
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="appearance-none border rounded-full py-1 pl-3 pr-7 font-sans text-[12px] leading-4 font-medium hover:opacity-90 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 cursor-pointer"
              >
                <option value="all">All Priorities</option>
                <option value="4">P1 - Urgent</option>
                <option value="3">P2 - High</option>
                <option value="2">P3 - Medium</option>
                <option value="1">P4 - Low</option>
              </select>
              <ChevronDown
                className="pointer-events-none w-3.5 h-3.5 text-on-surface-variant absolute right-2.5"
                aria-hidden="true"
              />
            </div>

            {/* Search Input Pill */}
            <div
              data-purpose="projects-search-wrap"
              className="flex items-center gap-2 border rounded-full px-3 py-1 w-full sm:w-64"
            >
              <Search
                className="w-3.5 h-3.5 text-on-surface-variant shrink-0"
                aria-hidden="true"
              />
              <input
                type="text"
                data-purpose="projects-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects, tags..."
                aria-label="Search projects, tags"
                className="bg-transparent border-none p-0 w-full font-sans text-[13px] leading-[18px] text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
              />
            </div>

            {/* Icon-Only Segmented View Switcher */}
            <div
              role="tablist"
              aria-label="Project views"
              data-purpose="projects-view-tablist"
              className="border rounded-full p-1 flex items-center gap-1 shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'board'}
                aria-label="Board View"
                title="Board View"
                data-purpose={activeView === 'board' ? 'projects-view-tab-active' : undefined}
                onClick={() => handleViewChange('board')}
                className={`rounded-full px-3 py-1 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 ${
                  activeView === 'board'
                    ? 'border shadow-sm text-on-surface'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'list'}
                aria-label="List View"
                title="List View"
                data-purpose={activeView === 'list' ? 'projects-view-tab-active' : undefined}
                onClick={() => handleViewChange('list')}
                className={`rounded-full px-3 py-1 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 ${
                  activeView === 'list'
                    ? 'border shadow-sm text-on-surface'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'timeline'}
                aria-label="Timeline"
                title="Timeline"
                data-purpose={activeView === 'timeline' ? 'projects-view-tab-active' : undefined}
                onClick={() => handleViewChange('timeline')}
                className={`rounded-full px-3 py-1 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 ${
                  activeView === 'timeline'
                    ? 'border shadow-sm text-on-surface'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Error message banner */}
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-error-container border border-error/30 text-on-error-container font-sans text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-xs font-semibold hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Main View Area */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeView}
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
              className="w-full flex-1 flex flex-col"
            >
              {activeView === 'board' && (
                <ProjectsBoardView
                  projects={filteredProjects}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDelete}
                  onEdit={(project) => setEditingProject(project)}
                  onNewProject={(defStatus) => {
                    setCreateDefaultStatus(defStatus || 'active');
                    setIsCreateOpen(true);
                  }}
                />
              )}

              {activeView === 'list' && (
                <ProjectsListView
                  projects={filteredProjects}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDelete}
                  onEdit={(project) => setEditingProject(project)}
                  onNewProject={() => {
                    setCreateDefaultStatus('active');
                    setIsCreateOpen(true);
                  }}
                />
              )}

              {activeView === 'timeline' && (
                <ProjectsTimelineView
                  projects={filteredProjects}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDelete}
                  onEdit={(project) => setEditingProject(project)}
                  onNewProject={() => {
                    setCreateDefaultStatus('active');
                    setIsCreateOpen(true);
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Modals */}
          <ProjectCreateModal
            isOpen={isCreateOpen}
            onClose={() => setIsCreateOpen(false)}
            defaultStatus={createDefaultStatus}
            onSuccess={(newProject) => {
              setOptimisticProjects({ type: 'add', project: newProject });
            }}
          />

          <ProjectEditModal
            project={editingProject}
            onClose={() => setEditingProject(null)}
            onSave={handleEditSave}
            onDelete={(id) => {
              setOptimisticProjects({ type: 'delete', projectId: id });
            }}
          />
        </div>
      </div>
    </div>
  );
}
