import React from 'react';

export default function DashboardLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 p-2.5 md:p-3.5 lg:p-4 min-w-0 animate-pulse">
      {/* Header Skeleton */}
      <div className="mb-2 flex w-full flex-col justify-between gap-2 border-b border-outline-variant/40 pb-4 sm:flex-row sm:items-baseline">
        <div className="h-10 w-64 sm:w-80 rounded-lg bg-surface-container-high" />
        <div className="h-4 w-36 rounded bg-surface-container-high" />
      </div>

      {/* Upper 2-Column Skeleton: Left (Telemetry + Expenses) & Right (Stretched Today Card) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch min-h-0">
        {/* Left Column */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4 min-w-0">
          {/* Life Score + Time Focused */}
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-4">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-4 sm:p-5"
              >
                <div className="h-4 w-24 rounded bg-surface-container-high" />
                <div className="h-9 w-20 rounded-lg bg-surface-container-high" />
                <div className="h-1 w-full rounded-full bg-surface-container-high" />
              </div>
            ))}
          </div>

          {/* Daily Streak */}
          <div className="flex flex-col gap-3 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 rounded bg-surface-container-high" />
              <div className="h-8 w-16 rounded-lg bg-surface-container-high" />
            </div>
            <div className="grid grid-cols-7 gap-2 pt-1">
              {Array.from({ length: 7 }).map((_, idx) => (
                <div key={idx} className="flex flex-col items-center gap-1.5">
                  <div className="h-2.5 w-3 rounded bg-surface-container-high" />
                  <div className="h-2 w-2 rounded-full bg-surface-container-high" />
                </div>
              ))}
            </div>
          </div>

          {/* Expenses + Embedded Pocket Money */}
          <div className="flex flex-1 flex-col justify-between gap-4 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="h-5 w-24 rounded bg-surface-container-high" />
              <div className="h-6 w-6 rounded-full bg-surface-container-high" />
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="h-28 w-28 sm:h-[120px] sm:w-[120px] shrink-0 rounded-full border-[12px] border-surface-container-high bg-surface-container-lowest" />
              <div className="flex flex-1 w-full flex-col gap-2">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-9 w-full rounded-full bg-surface-container-low"
                  />
                ))}
              </div>
            </div>

            <div className="border-t border-outline-variant/30 pt-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-3 w-24 rounded bg-surface-container-high" />
                <div className="h-4 w-10 rounded-full bg-surface-container-high" />
              </div>
              <div className="h-5 w-36 rounded bg-surface-container-high" />
              <div className="h-1 w-full rounded-full bg-surface-container-high" />
            </div>
          </div>
        </div>

        {/* Right Column: Today Card */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col min-w-0">
          <div className="flex h-full min-h-[420px] flex-col justify-between gap-5 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-5 sm:p-6">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="h-5 w-16 rounded bg-surface-container-high" />
                <div className="h-5 w-20 rounded-full bg-surface-container-high" />
              </div>

              <div className="rounded-xl border border-outline-variant/30 bg-surface-container-low p-5 space-y-3">
                <div className="h-3 w-20 rounded bg-surface-container-high" />
                <div className="h-5 w-72 max-w-full rounded bg-surface-container-high" />
                <div className="h-9 w-40 rounded-xl bg-surface-container-high" />
              </div>

              <div className="space-y-2 pt-1">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-11 w-full rounded-xl border border-outline-variant/30 bg-surface-container-low/70"
                  />
                ))}
              </div>
            </div>

            <div className="border-t border-outline-variant/30 pt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="h-9 rounded-lg bg-surface-container-low" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom 4 Equal-Width, Equal-Height Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 items-stretch min-h-0">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="flex min-h-[220px] flex-col overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest"
          >
            <div className="flex items-center justify-between border-b border-outline-variant/30 px-4 py-3.5">
              <div className="h-4 w-24 rounded bg-surface-container-high" />
              <div className="h-6 w-6 rounded-full bg-surface-container-high" />
            </div>
            <div className="flex flex-1 flex-col gap-3 bg-surface-container-low/55 p-4">
              <div className="flex-1 rounded-2xl border border-outline-variant/30 bg-surface-container p-4" />
              {idx === 3 && (
                <div className="h-10 w-full rounded-xl border border-outline-variant/40 bg-surface-container-lowest" />
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
