import React from 'react';
import '@/components/dashboard/dashboard-viewport.css';

export default function DashboardLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
      data-purpose="dashboard-stage"
    >
      <div
        className="flex w-full flex-col px-4 py-4 sm:px-6 lg:py-4 lg:pb-8 animate-pulse"
        data-purpose="dashboard-viewport-container"
      >
        <div
          className="flex flex-col gap-4 min-w-0 pb-0"
          data-purpose="dashboard-workspace"
        >
          {/* Header Skeleton (no bottom hairline on dashboard) */}
          <div className="mb-0 flex w-full shrink-0 flex-col justify-between gap-2 pb-0 sm:flex-row sm:items-baseline">
            <div className="h-9 w-64 sm:w-80 rounded-lg bg-surface-container" />
            <div className="h-4 w-36 rounded bg-surface-container" />
          </div>

          {/* Upper 2-Column Skeleton */}
          <section
            className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch"
            data-purpose="dashboard-upper-grid"
          >
            {/* Left Column */}
            <div
              className="lg:col-span-4 flex flex-col gap-3 min-w-0"
              data-purpose="left-telemetry-stack"
            >
              {/* Life Score + Time Focused */}
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 shrink-0 items-stretch">
                {(['life-score-card', 'time-focused-card'] as const).map((purpose) => (
                  <div
                    key={purpose}
                    data-purpose={purpose}
                    className="flex h-full min-h-[102px] flex-col overflow-hidden rounded-[16px] border"
                  >
                    <div
                      data-purpose="dashboard-forest-header"
                      className="px-4 py-2 shrink-0"
                    >
                      <div className="h-3.5 w-20 rounded bg-white/25" />
                    </div>
                    <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-2">
                      <div className="h-7 w-20 rounded-lg bg-surface-container" />
                      <div className="h-1 w-full rounded-full dash-track-bg" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Daily Streak */}
              <div
                data-purpose="daily-streak-card"
                className="flex shrink-0 flex-col overflow-hidden rounded-[16px] border"
              >
                <div
                  data-purpose="dashboard-forest-header"
                  className="px-4 py-2 flex items-center justify-between gap-2"
                >
                  <div className="h-4 w-24 rounded bg-white/25" />
                  <div className="h-3.5 w-12 rounded bg-white/25" />
                </div>
                <div className="px-4 py-3 grid grid-cols-7 gap-2">
                  {Array.from({ length: 7 }).map((_, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1.5">
                      <div className="h-3 w-3 rounded bg-surface-container" />
                      <div
                        className={
                          idx === 1
                            ? 'h-2.5 w-2.5 rounded-full bg-surface-container-high'
                            : 'h-2 w-2 rounded-full bg-surface-container'
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Expenses */}
              <div
                data-purpose="pocket-money-card"
                className="flex flex-1 min-h-[249px] flex-col overflow-hidden rounded-[16px] border"
              >
                <div
                  data-purpose="dashboard-forest-header"
                  className="px-4 py-2 flex items-center justify-between gap-2"
                >
                  <div className="h-4 w-20 rounded bg-white/25" />
                  <div className="flex items-center gap-2">
                    <div className="h-3.5 w-10 rounded bg-white/25" />
                    <div className="h-6 w-6 rounded-full bg-white/80" />
                  </div>
                </div>

                <div className="px-4 py-3 flex flex-1 flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="h-28 w-28 shrink-0 rounded-full border-[20px] border-surface-container bg-transparent" />
                  <div className="flex-1 w-full flex flex-col justify-center gap-2">
                    {[0, 1, 2].map((idx) => (
                      <div
                        key={idx}
                        data-purpose="expense-category-pill"
                        className="h-8 w-full rounded-full border"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Today Card */}
            <div className="lg:col-span-8 flex flex-col min-w-0">
              <div
                data-purpose="today-card"
                className="flex h-full min-h-[492px] flex-1 flex-col overflow-hidden rounded-[16px] border"
              >
                <div
                  data-purpose="dashboard-forest-header"
                  className="px-4 py-2 flex shrink-0 items-center justify-between"
                >
                  <div className="h-4 w-16 rounded bg-white/25" />
                  <div className="h-5 w-16 rounded-full bg-white/80" />
                </div>

                <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-3">
                  <div className="flex flex-col gap-3">
                    <div
                      data-purpose="today-featured-block"
                      className="shrink-0 rounded-[12px] border p-4 space-y-3"
                    >
                      <div className="h-5 w-72 max-w-full rounded bg-surface-container-high" />
                      <div className="h-8 w-40 rounded-full bg-surface-container-high" />
                    </div>

                    <div className="flex flex-col gap-2">
                      {[0, 1, 2].map((idx) => (
                        <div
                          key={idx}
                          data-purpose="today-task-row"
                          className="h-11 w-full rounded-[12px] border"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    <div className="h-8 w-24 rounded-full bg-surface-container-high" />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Bottom 4 Equal-Width, Equal-Height Cards */}
          <section
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch"
            data-purpose="dashboard-bottom-band"
          >
            {(['habits-card', 'submissions-card', 'projects-card', 'projects-ideas-card'] as const).map(
              (purpose, idx) => (
                <div
                  key={purpose}
                  data-purpose={purpose}
                  className="flex h-full min-h-[248px] flex-col overflow-hidden rounded-[16px] border"
                >
                  <div
                    data-purpose="bottom-card-header"
                    className="px-4 py-2 flex shrink-0 items-center justify-between"
                  >
                    <div className="h-4 w-24 rounded bg-white/25" />
                    <div className="h-6 w-6 rounded-full bg-white/80" />
                  </div>
                  <div
                    data-purpose="bottom-body-zone"
                    className="flex flex-1 flex-col gap-2 p-3"
                  >
                    <div
                      data-purpose="bottom-inset-panel"
                      className="flex-1 rounded-[12px] border p-4"
                    />
                    {idx === 3 && (
                      <div
                        data-purpose="ideas-capture-trigger"
                        className="flex h-9 w-full shrink-0 items-center justify-between rounded-[12px] border pl-3 pr-1"
                      >
                        <div className="h-3 w-28 rounded bg-surface-container" />
                        <div className="h-7 w-7 rounded-[8px] bg-surface-container-high" />
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
