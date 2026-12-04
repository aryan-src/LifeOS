import React from 'react';
import '@/components/assignments/assignments-viewport.css';

export default function AssignmentsLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-start font-sans antialiased"
      data-purpose="assignments-stage"
    >
      <div
        className="flex w-full flex-1 flex-col px-4 py-3 md:px-6 md:py-4 animate-pulse"
        data-purpose="assignments-viewport-container"
      >
        <div
          className="flex flex-1 flex-col gap-4 min-w-0 pb-0"
          data-purpose="assignments-workspace"
        >
          {/* Header Row Skeleton */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="h-9 w-48 rounded-lg bg-surface-container" />
            <div className="flex flex-wrap items-center gap-3">
              <div className="h-9 w-64 rounded-full bg-surface-container" />
              <div
                data-purpose="assignments-new-btn"
                className="h-9 w-36 rounded-full opacity-40"
              />
            </div>
          </div>

          {/* Slim Summary Strip Skeleton */}
          <div
            data-purpose="assignments-summary-strip"
            className="h-[44px] w-full rounded-xl border"
          />

          {/* Filter Bar Skeleton */}
          <div
            data-purpose="assignments-filter-bar"
            className="rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="h-7 flex-1 min-w-[200px] rounded-full bg-surface-container" />
            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-7 w-28 rounded-full bg-surface-container" />
              ))}
            </div>
          </div>

          {/* Bento 3-Card Layout Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch flex-1">
            <div
              data-purpose="assignments-bento-card"
              className="lg:col-span-2 rounded-2xl border overflow-hidden flex flex-col min-h-96"
            >
              <div
                data-purpose="assignments-bento-header"
                className="px-4 py-3 flex items-center justify-between"
              >
                <div className="h-4 w-28 rounded bg-white/25" />
                <div className="h-4 w-24 rounded bg-white/25" />
              </div>
              <div className="flex-1 flex flex-col items-center justify-center gap-2 p-6">
                <div className="h-10 w-10 rounded-full bg-surface-container" />
                <div className="h-4 w-44 rounded bg-surface-container" />
                <div className="h-3 w-52 rounded bg-surface-container" />
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  data-purpose="assignments-bento-card"
                  className="flex-1 rounded-2xl border overflow-hidden flex flex-col"
                >
                  <div
                    data-purpose="assignments-bento-header"
                    className="px-4 py-3 flex items-center gap-2"
                  >
                    <div className="h-4 w-24 rounded bg-white/25" />
                    <div className="h-5 w-6 rounded-full bg-white/60" />
                  </div>
                  <div className="flex-1 flex items-center justify-center p-6">
                    <div className="h-4 w-48 rounded bg-surface-container" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
