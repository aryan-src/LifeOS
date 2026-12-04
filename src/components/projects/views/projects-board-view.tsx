'use client';

import React, { useState, useEffect } from 'react';
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from '@hello-pangea/dnd';
import type { ProjectWithMetrics } from '@/lib/actions/projects';
import type { ProjectStatus } from '@/types/database.types';
import {
  PRIORITY_CONFIG,
  getBoardDeadlineBadge,
} from '../project-helpers';
import { Clock, Inbox } from 'lucide-react';

interface ProjectsBoardViewProps {
  projects: ProjectWithMetrics[];
  onStatusChange: (projectId: string, newStatus: ProjectStatus) => void;
  onDelete: (projectId: string) => void;
  onEdit: (project: ProjectWithMetrics) => void;
  onNewProject: (defaultStatus?: ProjectStatus) => void;
}

const COLUMNS: { id: ProjectStatus; title: string }[] = [
  { id: 'backlog', title: 'Backlog' },
  { id: 'active', title: 'Active' },
  { id: 'paused', title: 'Paused' },
  { id: 'completed', title: 'Completed' },
];

const TABULAR_NUMS_STYLE: React.CSSProperties = {
  fontVariantNumeric: 'lining-nums tabular-nums',
};

function ColumnHeaderCell({
  title,
  count,
}: {
  title: string;
  count: number;
}) {
  return (
    <div className="px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span
          data-purpose="projects-kanban-header-dot"
          className="w-2 h-2 rounded-full shrink-0"
          aria-hidden="true"
        />
        <h2 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold">
          {title}
        </h2>
      </div>
      <span
        data-purpose="projects-kanban-count"
        className="rounded-full w-5 h-5 inline-flex items-center justify-center font-mono text-[11px] leading-4 font-medium tabular-nums shrink-0"
        style={TABULAR_NUMS_STYLE}
      >
        {count}
      </span>
    </div>
  );
}

function EmptyColumnState({
  columnId,
  onNewProject,
}: {
  columnId: ProjectStatus;
  onNewProject: (defaultStatus?: ProjectStatus) => void;
}) {
  return (
    <div
      data-purpose="projects-empty-column-card"
      className="my-auto border border-dashed rounded-xl py-6 px-4 flex flex-col items-center justify-center gap-1 text-center"
    >
      <Inbox className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
      <span className="font-sans text-[13px] leading-[18px] text-on-surface-variant">
        No cards yet
      </span>
      <button
        type="button"
        data-purpose="projects-empty-add-btn"
        onClick={() => onNewProject(columnId)}
        className="font-sans text-[12px] leading-4 font-medium hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 rounded"
      >
        + Add project
      </button>
    </div>
  );
}

export function ProjectsBoardView({
  projects,
  onStatusChange,
  onEdit,
  onNewProject,
}: ProjectsBoardViewProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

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
    onStatusChange(draggableId, newStatus);
  };

  const renderHeaderBar = () => (
    <div
      data-purpose="projects-kanban-header"
      className="hidden lg:grid lg:grid-cols-4 divide-x"
    >
      {COLUMNS.map((column) => {
        const count = projects.filter((p) => p.status === column.id).length;
        return (
          <ColumnHeaderCell
            key={column.id}
            title={column.title}
            count={count}
          />
        );
      })}
    </div>
  );

  return (
    <section
      data-purpose="projects-kanban-board"
      aria-label="Projects Kanban Board"
      className="w-full rounded-2xl border overflow-hidden shadow-sm flex flex-col flex-1"
    >
      {/* Continuous Top Forest-Green Header Bar on Desktop */}
      {renderHeaderBar()}

      {/* Continuous Divided 4-Column Body */}
      {isMounted ? (
        <DragDropContext onDragEnd={handleDragEnd}>
          <div
            data-purpose="projects-kanban-body"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x flex-1"
          >
            {COLUMNS.map((column) => {
              const columnProjects = projects.filter((p) => p.status === column.id);

              return (
                <div
                  key={column.id}
                  data-purpose="projects-kanban-column"
                  className="flex flex-col min-w-0 md:border-r md:even:border-r-0 lg:border-r-0"
                >
                  {/* Responsive Header Bar (< lg screens) */}
                  <div
                    data-purpose="projects-kanban-mobile-header"
                    className="lg:hidden"
                  >
                    <ColumnHeaderCell
                      title={column.title}
                      count={columnProjects.length}
                    />
                  </div>

                  <Droppable droppableId={column.id}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`p-2 flex flex-col gap-3 flex-1 min-h-96 transition-colors ${
                          snapshot.isDraggingOver ? 'bg-surface-container/40' : ''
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
                                  opacity: draggableSnapshot.isDragging ? 0.92 : 1,
                                }}
                              >
                                <BoardProjectCard
                                  project={project}
                                  onEdit={onEdit}
                                />
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}

                        {columnProjects.length === 0 && (
                          <EmptyColumnState
                            columnId={column.id}
                            onNewProject={onNewProject}
                          />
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
        /* SSR Fallback */
        <div
          data-purpose="projects-kanban-body"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x flex-1"
        >
          {COLUMNS.map((column) => {
            const columnProjects = projects.filter((p) => p.status === column.id);

            return (
              <div
                key={column.id}
                data-purpose="projects-kanban-column"
                className="flex flex-col min-w-0 md:border-r md:even:border-r-0 lg:border-r-0"
              >
                <div
                  data-purpose="projects-kanban-mobile-header"
                  className="lg:hidden"
                >
                  <ColumnHeaderCell
                    title={column.title}
                    count={columnProjects.length}
                  />
                </div>

                <div className="p-2 flex flex-col gap-3 flex-1 min-h-96">
                  {columnProjects.map((project) => (
                    <BoardProjectCard
                      key={project.id}
                      project={project}
                      onEdit={onEdit}
                    />
                  ))}
                  {columnProjects.length === 0 && (
                    <EmptyColumnState
                      columnId={column.id}
                      onNewProject={onNewProject}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function BoardProjectCard({
  project,
  onEdit,
}: {
  project: ProjectWithMetrics;
  onEdit: (project: ProjectWithMetrics) => void;
}) {
  const priorityInfo = PRIORITY_CONFIG[project.priority] || PRIORITY_CONFIG[2];
  const deadlineBadge = getBoardDeadlineBadge(project.target_date);
  const rawCompletion =
    project.total_tasks > 0
      ? Math.round((project.completed_tasks / project.total_tasks) * 100)
      : project.completion_percentage || 0;
  const completionPercentage = Number.isFinite(rawCompletion)
    ? Math.max(0, Math.min(100, Math.round(rawCompletion)))
    : 0;

  return (
    <article
      data-purpose="project-board-card"
      onClick={() => onEdit(project)}
      className="group border rounded-xl p-3 shadow-md flex flex-col gap-3 cursor-pointer transition-shadow hover:shadow-lg"
    >
      {/* Row 1: Title & Priority Pill */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-sans text-[15px] leading-5 tracking-[-0.1px] font-semibold text-on-surface truncate">
          {project.title}
        </h3>
        <span
          className={`${priorityInfo.pillClass} rounded-full px-2 py-0.5 font-mono text-[11px] leading-4 font-medium shrink-0`}
          style={TABULAR_NUMS_STYLE}
        >
          {priorityInfo.shortLabel}
        </span>
      </div>

      {/* Row 2: Progress Track & Percentage */}
      <div className="flex items-center gap-2">
        <div
          role="progressbar"
          aria-label={`${project.title} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completionPercentage}
          data-purpose="project-progress-track"
          className="h-1.5 flex-1 rounded-full overflow-hidden"
        >
          <div
            data-purpose="project-progress-fill"
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
        <span
          className="font-mono text-[11px] leading-4 font-medium text-on-surface-variant tabular-nums shrink-0"
          style={TABULAR_NUMS_STYLE}
        >
          {`${completionPercentage}%`}
        </span>
      </div>

      {/* Row 3: Slug */}
      <span
        className="font-mono text-[11px] leading-4 text-on-surface-variant truncate"
        style={TABULAR_NUMS_STYLE}
      >
        {`#${project.slug}`}
      </span>

      {/* Row 4: Full-Width Deadline Pill */}
      <div
        className={`w-full ${deadlineBadge.pillClass} rounded-full px-2 py-1 inline-flex items-center gap-1 font-mono text-[11px] leading-4 font-medium`}
        style={TABULAR_NUMS_STYLE}
      >
        <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span className="truncate">{deadlineBadge.label}</span>
      </div>
    </article>
  );
}
