'use client';

import React, { useOptimistic, useTransition, useState, useMemo } from 'react';
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from '@hello-pangea/dnd';
import { ProjectCard } from './project-card';
import {
  updateProjectStatus,
  deleteProject,
  createProject,
  type ProjectWithMetrics,
} from '@/lib/actions/projects';
import type { ProjectStatus } from '@/types/database.types';
import { PageHeader } from '@/components/ui/page-title';
import { Card } from '@/components/ui/card';
import './projects-viewport.css';

interface KanbanBoardClientProps {
  initialProjects: ProjectWithMetrics[];
}

const COLUMNS: { id: ProjectStatus; title: string; dotClass: string; badgeClass: string }[] = [
  {
    id: 'backlog',
    title: 'Backlog',
    dotClass: 'bg-outline',
    badgeClass: 'bg-surface-container text-on-surface-variant border border-outline-variant/60',
  },
  {
    id: 'active',
    title: 'Active',
    dotClass: 'bg-secondary',
    badgeClass: 'bg-secondary-container text-on-secondary-container border border-secondary/25 font-medium',
  },
  {
    id: 'paused',
    title: 'Paused',
    dotClass: 'bg-tertiary',
    badgeClass: 'bg-tertiary-container/60 text-on-tertiary-container border border-tertiary/30 font-medium',
  },
  {
    id: 'completed',
    title: 'Completed',
    dotClass: 'bg-secondary',
    badgeClass: 'bg-secondary-container text-on-secondary-container border border-secondary/25 font-medium',
  },
];

export function KanbanBoardClient({ initialProjects }: KanbanBoardClientProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'board' | 'list' | 'timeline'>('board');
  const [isMounted, setIsMounted] = useState(false);
  const [, startTransition] = useTransition();

  // Non-blocking tab switching via concurrent transitions
  const handleTabChange = (tab: 'board' | 'list' | 'timeline') => {
    startTransition(() => {
      setActiveTab(tab);
    });
  };

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  // Optimistic board updates using React 19 useOptimistic
  const [optimisticProjects, setOptimisticProjects] = useOptimistic(
    initialProjects,
    (
      state,
      update:
        | { type: 'move'; projectId: string; newStatus: ProjectStatus }
        | { type: 'delete'; projectId: string }
    ) => {
      if (update.type === 'move') {
        return state.map((p) =>
          p.id === update.projectId ? { ...p, status: update.newStatus } : p
        );
      }
      if (update.type === 'delete') {
        return state.filter((p) => p.id !== update.projectId);
      }
      return state;
    }
  );

  // Compute calm editorial metrics with useMemo
  const { activeCount, completedCount, pausedCount, avgVelocity } = useMemo(() => {
    const active = optimisticProjects.filter((p) => p.status === 'active').length;
    const completed = optimisticProjects.filter((p) => p.status === 'completed').length;
    const paused = optimisticProjects.filter((p) => p.status === 'paused').length;
    const avg =
      optimisticProjects.length > 0
        ? Math.round(
            optimisticProjects.reduce((acc, p) => acc + (p.completion_percentage || 0), 0) /
              optimisticProjects.length
          )
        : 0;
    return { activeCount: active, completedCount: completed, pausedCount: paused, avgVelocity: avg };
  }, [optimisticProjects]);

  // Memoize column project groupings to avoid repetitive filtering on every render cycle
  const projectsByStatus = useMemo(() => {
    const map: Record<ProjectStatus, ProjectWithMetrics[]> = {
      backlog: [],
      active: [],
      paused: [],
      completed: [],
    };
    for (const p of optimisticProjects) {
      if (map[p.status]) {
        map[p.status].push(p);
      }
    }
    return map;
  }, [optimisticProjects]);

  const handleDragEnd = (result: DropResult) => {
    const { source, destination, draggableId } = result;

    if (!destination) return;
    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    ) {
      return;
    }

    const newStatus = destination.droppableId as ProjectStatus;

    // React 19 instantaneous optimistic drag update
    startTransition(async () => {
      setOptimisticProjects({
        type: 'move',
        projectId: draggableId,
        newStatus,
      });

      const res = await updateProjectStatus(draggableId, newStatus);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to move project. Reverted.');
      }
    });
  };

  const handleDelete = (projectId: string) => {
    startTransition(async () => {
      setOptimisticProjects({ type: 'delete', projectId });
      const res = await deleteProject(projectId);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to delete project.');
      }
    });
  };

  const tabularNumsStyle: React.CSSProperties = {
    fontVariantNumeric: 'lining-nums tabular-nums',
  };

  return (
    <div
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
      data-purpose="projects-stage"
    >
      <div
        className="flex w-full flex-col p-3 md:p-4 lg:px-6 lg:pt-4 lg:pb-8 transition-colors"
        data-purpose="projects-viewport-container"
      >
        <div
          className="flex flex-col gap-4 min-w-0 pb-0"
          data-purpose="projects-workspace"
        >
          {/* Sub-header / Context Ribbon */}
          <PageHeader
            title="Projects"
            align="center"
            className="!border-b-0 !pb-0 !mb-0 [&_h1]:text-[clamp(1.875rem,1.4vw+1.1rem,2.5rem)] [&_h1]:leading-[1.08]"
            actions={
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center p-1 bg-surface-container border border-outline-variant rounded-xl font-sans text-xs">
                  <button
                    onClick={() => handleTabChange('board')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'board'
                        ? 'bg-surface-container-lowest shadow-xs text-on-surface font-semibold border border-outline-variant/60'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">view_kanban</span>
                    <span>Board View</span>
                  </button>
                  <button
                    onClick={() => handleTabChange('list')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'list'
                        ? 'bg-surface-container-lowest shadow-xs text-on-surface font-semibold border border-outline-variant/60'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">format_list_bulleted</span>
                    <span>List View</span>
                  </button>
                  <button
                    onClick={() => handleTabChange('timeline')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'timeline'
                        ? 'bg-surface-container-lowest shadow-xs text-on-surface font-semibold border border-outline-variant/60'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">timeline</span>
                    <span>Timeline</span>
                  </button>
                </div>

                <button
                  onClick={() => setIsCreateOpen(!isCreateOpen)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:opacity-90 font-sans text-xs md:text-sm font-medium shadow-xs transition-opacity cursor-pointer"
                  type="button"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
                  <span>New Project</span>
                </button>
              </div>
            }
          />

          {/* Metric Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card
              padding="none"
              surface="lowest"
              data-purpose="projects-kpi-card"
              className="flex min-h-[108px] flex-col justify-between gap-3 p-5 !border-outline-variant"
            >
              <div className="flex items-center justify-between font-sans text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
                <span>Active Workstreams</span>
                <span className="w-2 h-2 rounded-full bg-secondary" aria-hidden="true" />
              </div>
              <div className="flex items-baseline gap-2.5">
                <span
                  className="font-mono text-[26px] leading-none font-bold tracking-tight text-on-surface"
                  style={tabularNumsStyle}
                >
                  {activeCount}
                </span>
                <span className="px-2 py-0.5 font-sans text-[11px] font-medium bg-secondary-container text-on-secondary-container border border-secondary/20 rounded-md">
                  Across Domains
                </span>
              </div>
            </Card>

            <Card
              padding="none"
              surface="lowest"
              data-purpose="projects-kpi-card"
              className="flex min-h-[108px] flex-col justify-between gap-3 p-5 !border-outline-variant"
            >
              <div className="flex items-center justify-between font-sans text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
                <span>Overall Velocity</span>
                <span className="material-symbols-outlined text-[16px] text-outline" aria-hidden="true">trending_up</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span
                  className="font-mono text-[26px] leading-none font-bold tracking-tight text-on-surface"
                  style={tabularNumsStyle}
                >
                  {avgVelocity}%
                </span>
                <span className="font-sans text-xs text-outline">Avg card pace</span>
              </div>
            </Card>

            <Card
              padding="none"
              surface="lowest"
              data-purpose="projects-kpi-card"
              className="flex min-h-[108px] flex-col justify-between gap-3 p-5 !border-outline-variant"
            >
              <div className="flex items-center justify-between font-sans text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
                <span>Completed / Q4</span>
                <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">check_circle</span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span
                  className="font-mono text-[26px] leading-none font-bold tracking-tight text-on-surface"
                  style={tabularNumsStyle}
                >
                  {completedCount}
                </span>
                <span className="px-2 py-0.5 font-sans text-[11px] font-medium bg-secondary-container text-on-secondary-container border border-secondary/20 rounded-md">
                  Achieved
                </span>
              </div>
            </Card>

            <Card
              padding="none"
              surface="lowest"
              data-purpose="projects-kpi-card"
              className="flex min-h-[108px] flex-col justify-between gap-3 p-5 !border-outline-variant"
            >
              <div className="flex items-center justify-between font-sans text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
                <span>Stalled Items</span>
                <span className="material-symbols-outlined text-[16px] text-on-tertiary-container" aria-hidden="true">pause_circle</span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span
                  className="font-mono text-[26px] leading-none font-bold tracking-tight text-on-surface"
                  style={tabularNumsStyle}
                >
                  {pausedCount}
                </span>
                <span className="px-2 py-0.5 font-sans text-[11px] font-medium bg-surface-container text-on-surface-variant border border-outline-variant rounded-md">
                  On hold
                </span>
              </div>
            </Card>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="flex items-center justify-between rounded-2xl border border-error/30 bg-error-container p-4 text-on-error-container">
              <div className="flex items-center gap-2 font-sans text-sm font-medium">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">error</span>
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="font-sans text-xs font-semibold hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Inline Create Project Form */}
          {isCreateOpen && (
            <div className="p-6 bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">add_box</span>
                  <h3 className="font-sans text-sm font-semibold text-on-surface">Initiate New Project</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="text-outline hover:text-on-surface p-1 rounded cursor-pointer"
                  aria-label="Close create project form"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                </button>
              </div>

              <form
                action={async (formData: FormData) => {
                  const res = await createProject(null, formData);
                  if (res.success) {
                    setIsCreateOpen(false);
                  } else {
                    setErrorMessage(res.error || 'Failed to create project.');
                  }
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="font-sans text-xs font-medium text-on-surface-variant">Project Title</label>
                    <input
                      name="title"
                      required
                      placeholder="e.g. 'Operating System Revision'"
                      className="w-full bg-surface-container-low rounded-xl border border-outline-variant px-3 py-2 font-sans text-sm text-on-surface focus:outline-none focus:border-secondary placeholder:text-outline"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-sans text-xs font-medium text-on-surface-variant">Target Deadline</label>
                    <input
                      name="targetDate"
                      type="date"
                      className="w-full bg-surface-container-low rounded-xl border border-outline-variant px-3 py-2 font-mono text-sm text-on-surface focus:outline-none focus:border-secondary"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-sans text-xs font-medium text-on-surface-variant">Description & Scope</label>
                  <textarea
                    name="description"
                    rows={2}
                    placeholder="High-level objectives, deliverables, and requirements..."
                    className="w-full bg-surface-container-low rounded-xl border border-outline-variant p-3 font-sans text-sm text-on-surface focus:outline-none focus:border-secondary placeholder:text-outline"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="font-sans text-xs font-medium text-on-surface-variant">Priority:</span>
                      <select
                        name="priority"
                        defaultValue="2"
                        className="bg-surface-container-low rounded-xl border border-outline-variant px-2.5 py-1.5 font-sans text-xs text-on-surface focus:outline-none focus:border-secondary"
                      >
                        <option value="4">P1 - Urgent</option>
                        <option value="3">P2 - High</option>
                        <option value="2">P3 - Medium</option>
                        <option value="1">P4 - Low</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-sans text-xs font-medium text-on-surface-variant">Budget (₹):</span>
                      <input
                        name="budget"
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        defaultValue="0"
                        className="w-28 bg-surface-container-low rounded-xl border border-outline-variant px-2.5 py-1.5 font-mono text-xs text-on-surface focus:outline-none focus:border-secondary"
                        style={tabularNumsStyle}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCreateOpen(false)}
                      className="rounded-xl px-4 py-1.5 font-sans text-xs font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-primary px-4 py-1.5 font-sans text-xs font-medium text-on-primary hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      Create Project
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Board Container */}
          <div className="w-full overflow-x-auto pb-8">
            {isMounted ? (
              <DragDropContext onDragEnd={handleDragEnd}>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 min-w-[1020px] items-start">
                  {COLUMNS.map((column) => {
                    const columnProjects = projectsByStatus[column.id] || [];

                    return (
                      <div
                        key={column.id}
                        data-purpose="projects-kanban-column"
                        className="flex flex-col bg-surface-container-lowest border border-outline-variant rounded-2xl p-3.5"
                      >
                        {/* Column Header */}
                        <div className="flex items-center justify-between px-1.5 py-1 mb-2.5">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${column.dotClass}`} aria-hidden="true" />
                            <span className="font-sans text-[14px] font-semibold tracking-tight text-on-surface">
                              {column.title}
                            </span>
                            <span
                              className={`font-mono text-[11px] px-2 py-0.5 rounded-full ${column.badgeClass}`}
                              style={tabularNumsStyle}
                            >
                              {columnProjects.length}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setIsCreateOpen(true)}
                            className="flex h-[22px] w-[22px] items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-primary transition-colors hover:border-primary cursor-pointer"
                            title={`Add card to ${column.title}`}
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">add</span>
                          </button>
                        </div>

                        {/* Droppable Area */}
                        <Droppable droppableId={column.id}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.droppableProps}
                              className={`flex flex-col gap-3 flex-1 min-h-[360px] rounded-xl p-0.5 transition-colors ${
                                snapshot.isDraggingOver ? 'bg-surface-container/60 ring-1 ring-outline-variant' : ''
                              }`}
                            >
                              {columnProjects.map((project, index) => (
                                <Draggable
                                  key={project.id}
                                  draggableId={project.id}
                                  index={index}
                                >
                                  {(draggableProvided, draggableSnapshot) => (
                                    <div
                                      ref={draggableProvided.innerRef}
                                      {...draggableProvided.draggableProps}
                                      {...draggableProvided.dragHandleProps}
                                      style={{
                                        ...draggableProvided.draggableProps.style,
                                        opacity: draggableSnapshot.isDragging ? 0.85 : 1,
                                      }}
                                    >
                                      <ProjectCard
                                        project={project}
                                        onDelete={handleDelete}
                                      />
                                    </div>
                                  )}
                                </Draggable>
                              ))}
                              {provided.placeholder}

                              {columnProjects.length === 0 && (
                                <div className="flex flex-col items-center justify-center p-6 border border-dashed border-outline-variant bg-background/60 rounded-xl text-on-surface-variant gap-1.5 my-auto">
                                  <span className="material-symbols-outlined text-[24px] text-outline" aria-hidden="true">
                                    inbox
                                  </span>
                                  <span className="font-sans text-xs text-outline">No cards yet</span>
                                  <button
                                    type="button"
                                    onClick={() => setIsCreateOpen(true)}
                                    className="mt-1 font-sans text-xs font-medium text-secondary hover:underline cursor-pointer"
                                  >
                                    + Add project
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </Droppable>
                      </div>
                    );
                  })}
                </div>
              </DragDropContext>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 min-w-[1020px] items-start">
                {COLUMNS.map((column) => {
                  const columnProjects = projectsByStatus[column.id] || [];

                  return (
                    <div
                      key={column.id}
                      data-purpose="projects-kanban-column"
                      className="flex flex-col bg-surface-container-lowest border border-outline-variant rounded-2xl p-3.5"
                    >
                      <div className="flex items-center justify-between px-1.5 py-1 mb-2.5">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${column.dotClass}`} aria-hidden="true" />
                          <span className="font-sans text-[14px] font-semibold tracking-tight text-on-surface">
                            {column.title}
                          </span>
                          <span
                            className={`font-mono text-[11px] px-2 py-0.5 rounded-full ${column.badgeClass}`}
                            style={tabularNumsStyle}
                          >
                            {columnProjects.length}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 flex-1 min-h-[360px] p-0.5">
                        {columnProjects.map((project) => (
                          <ProjectCard
                            key={project.id}
                            project={project}
                            onDelete={handleDelete}
                          />
                        ))}

                        {columnProjects.length === 0 && (
                          <div className="flex flex-col items-center justify-center p-6 border border-dashed border-outline-variant bg-background/60 rounded-xl text-on-surface-variant gap-1.5 my-auto">
                            <span className="material-symbols-outlined text-[24px] text-outline" aria-hidden="true">
                              inbox
                            </span>
                            <span className="font-sans text-xs text-outline">No cards yet</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
