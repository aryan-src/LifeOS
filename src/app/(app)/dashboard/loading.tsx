import React from 'react';
import '@/components/dashboard/dashboard-viewport.css';

export default function DashboardLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
      data-purpose="dashboard-stage"
    >
      <div
        className="flex w-full flex-col p-3 md:p-4 lg:px-6 lg:pt-4 lg:pb-8 animate-pulse"
        data-purpose="dashboard-viewport-container"
      >
        <div
          className="flex flex-col gap-[13px] min-w-0 pb-0"
          data-purpose="dashboard-workspace"
        >
          {/* Header Skeleton (no bottom hairline on dashboard) */}
          <div className="mb-0 flex w-full shrink-0 flex-col justify-between gap-2 pb-0 sm:flex-row sm:items-baseline">
            <div className="h-9 w-64 sm:w-80 rounded-lg bg-surface-container" />
            <div className="h-4 w-36 rounded bg-surface-container" />
          </div>

          {/* Upper 2-Column Skeleton: Left (Telemetry + Expenses) & Right (Today Card) */}
          <section
            className="grid grid-cols-1 lg:grid-cols-12 gap-[10px] items-stretch"
            data-purpose="dashboard-upper-grid"
          >
            {/* Left Column */}
            <div
              className="lg:col-span-4 flex flex-col gap-[8px] min-w-0"
              data-purpose="left-telemetry-stack"
            >
              {/* Life Score + Time Focused */}
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-[8px] shrink-0 items-stretch">
                {(['life-score-card', 'time-focused-card'] as const).map((purpose) => (
                  <div
                    key={purpose}
                    data-purpose={purpose}
                    className="flex h-full min-h-[102px] flex-col justify-between gap-2 rounded-2xl border border-outline-variant bg-surface-container-lowest px-[17px] py-[16px]"
                  >
                    <div className="h-3.5 w-20 rounded bg-surface-container" />
                    <div className="h-7 w-20 rounded-lg bg-surface-container" />
                    <div className="h-1 w-full rounded-full bg-surface-container" />
                  </div>
                ))}
              </div>

              {/* Daily Streak */}
              <div
                data-purpose="daily-streak-card"
                className="flex shrink-0 min-h-[125px] flex-col justify-between gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest px-[17px] py-[16px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="h-4 w-24 rounded bg-surface-container" />
                  <div className="flex flex-col items-end">
                    <div className="h-6 w-14 rounded-lg bg-surface-container" />
                    <div className="mt-2 h-1 w-24 rounded-full bg-surface-container" />
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1 pt-0.5">
                  {Array.from({ length: 7 }).map((_, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1.5">
                      <div className="h-2.5 w-3 rounded bg-surface-container" />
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
                className="flex flex-1 min-h-[249px] flex-col justify-between gap-4 rounded-[20px] border border-outline-variant bg-surface-container-lowest px-5 py-[18px]"
              >
                <div className="flex shrink-0 items-center justify-between gap-2">
                  <div className="h-4 w-20 rounded bg-surface-container" />
                  <div className="flex items-center gap-3">
                    <div className="h-5 w-12 rounded bg-surface-container" />
                    <div className="h-[19px] w-[19px] rounded-full border border-outline-variant bg-surface-container-lowest" />
                  </div>
                </div>

                <div className="flex flex-1 flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="h-[128px] w-[128px] shrink-0 rounded-full border-[10px] border-surface-container bg-transparent" />
                  <div className="flex-1 w-full flex flex-col justify-center gap-[10px]">
                    {[0, 1, 2].map((idx) => (
                      <div
                        key={idx}
                        className="h-[41px] w-full rounded-full border border-outline-variant bg-background"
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
                className="flex h-full min-h-[492px] flex-1 flex-col p-4 sm:p-[25.5px] rounded-2xl border border-outline-variant bg-surface-container-lowest"
              >
                <div className="mb-4 flex shrink-0 items-center justify-between">
                  <div className="h-5 w-16 rounded bg-surface-container" />
                  <div className="h-[25px] w-20 rounded-full border border-outline-variant bg-surface-container" />
                </div>

                <div
                  data-purpose="today-featured-block"
                  className="shrink-0 rounded-xl border border-outline-variant bg-surface-container px-4 py-[17px] space-y-3"
                >
                  <div className="h-5 w-72 max-w-full rounded bg-surface-container-high" />
                  <div
                    data-purpose="today-start-focus-btn"
                    className="h-7 w-44 rounded-lg bg-surface-container-high"
                  />
                </div>

                <div className="mt-4 flex flex-col gap-[11px]">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      data-purpose="today-task-row"
                      className="h-[40px] w-full rounded-xl border border-outline-variant bg-background"
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Bottom 4 Equal-Width, Equal-Height Cards */}
          <section
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[11px] items-stretch"
            data-purpose="dashboard-bottom-band"
          >
            {(['habits-card', 'submissions-card', 'projects-card', 'projects-ideas-card'] as const).map(
              (purpose, idx) => (
                <div
                  key={purpose}
                  data-purpose={purpose}
                  className="flex h-full min-h-[248px] flex-col overflow-hidden rounded-3xl border border-outline-variant bg-surface-container-lowest"
                >
                  <div className="flex h-12 shrink-0 items-center justify-between border-b border-outline-variant/60 bg-surface-container-lowest px-4">
                    <div className="h-4 w-24 rounded bg-surface-container" />
                    <div className="h-[19px] w-[19px] rounded-full border border-outline-variant bg-surface-container-lowest" />
                  </div>
                  <div className="flex flex-1 flex-col gap-[10px] bg-surface-container p-[12.5px]">
                    <div
                      data-purpose="bottom-inset-panel"
                      className={`flex-1 rounded-[20px] border border-outline-variant bg-surface-container-high p-3.5 ${
                        idx === 3 ? 'min-h-[129.5px]' : ''
                      }`}
                    />
                    {idx === 3 && (
                      <div
                        data-purpose="ideas-capture-trigger"
                        className="flex h-[33px] w-full shrink-0 items-center justify-between rounded-[8.5px] border border-outline-variant bg-surface-container-lowest pl-3 pr-1.5"
                      >
                        <div className="h-3 w-28 rounded bg-surface-container" />
                        <div className="h-6 w-6 rounded-[6px] bg-surface-container-high" />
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
