import React from 'react';
import '@/components/projects/projects-viewport.css';

export default function ProjectsLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-start font-sans antialiased"
      data-purpose="projects-stage"
    >
      <div
        className="flex w-full flex-1 flex-col px-4 py-3 md:px-6 md:py-4 animate-pulse"
        data-purpose="projects-viewport-container"
      >
        <div
          className="flex flex-1 flex-col gap-4 min-w-0 pb-0"
          data-purpose="projects-workspace"
        >
          {/* Page Header Skeleton */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="h-9 w-36 rounded-lg bg-surface-container" />
            <div
              data-purpose="projects-new-btn"
              className="h-8 w-32 rounded-full opacity-40"
            />
          </div>

          {/* 4 KPI Cards Skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                data-purpose="projects-kpi-card"
                className="border rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <div className="h-3.5 w-28 rounded bg-surface-container" />
                  <div className="h-3.5 w-3.5 rounded-full bg-surface-container" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-7 w-10 rounded-lg bg-surface-container" />
                  <div className="h-5 w-20 rounded-lg bg-surface-container" />
                </div>
              </div>
            ))}
          </div>

          {/* Filter Bar Skeleton */}
          <div
            data-purpose="projects-filter-bar"
            className="border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm"
          >
            <div className="h-7 w-32 rounded-full bg-surface-container" />
            <div className="h-7 w-full sm:w-64 rounded-full bg-surface-container" />
            <div className="h-8 w-32 rounded-full bg-surface-container" />
          </div>

          {/* Unified 4-Column Kanban Board Skeleton */}
          <div
            data-purpose="projects-kanban-board"
            className="w-full rounded-2xl border overflow-hidden shadow-sm flex flex-col flex-1"
          >
            <div
              data-purpose="projects-kanban-header"
              className="hidden lg:grid lg:grid-cols-4 divide-x"
            >
              {[1, 2, 3, 4].map((col) => (
                <div key={col} className="px-4 py-3 flex items-center justify-between">
                  <div className="h-4 w-20 rounded bg-white/25" />
                  <div className="h-5 w-5 rounded-full bg-white/60" />
                </div>
              ))}
            </div>

            <div
              data-purpose="projects-kanban-body"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x flex-1"
            >
              {[1, 2, 3, 4].map((col) => (
                <div
                  key={col}
                  data-purpose="projects-kanban-column"
                  className="p-2 flex flex-col gap-3 min-h-96"
                >
                  {col <= 2 && (
                    <div
                      data-purpose="project-board-card"
                      className="border rounded-xl p-3 shadow-md flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="h-4 w-32 rounded bg-surface-container" />
                        <div className="h-5 w-8 rounded-full bg-surface-container" />
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-surface-container" />
                      <div className="h-3 w-24 rounded bg-surface-container" />
                      <div className="h-6 w-full rounded-full bg-surface-container" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
