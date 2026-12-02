import React from 'react';

export default function DashboardLoading() {
  return (
    <div className="mx-auto flex flex-1 min-h-0 w-full max-w-[1440px] flex-col gap-3 lg:gap-[clamp(8px,1.2dvh,16px)] p-2.5 md:p-3.5 lg:px-4 lg:py-[clamp(6px,1dvh,12px)] min-w-0 animate-pulse">
      {/* Header Skeleton */}
      <div className="mb-0 flex w-full shrink-0 flex-col justify-between gap-2 border-b border-outline-variant/40 pb-1.5 sm:flex-row sm:items-baseline">
        <div className="h-9 w-64 sm:w-80 rounded-lg bg-surface-container-high" />
        <div className="h-4 w-36 rounded bg-surface-container-high" />
      </div>

      {/* Upper 2-Column Skeleton: Left (Telemetry + Expenses) & Right (Stretched Today Card) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] gap-3 lg:gap-[clamp(10px,1.4dvh,16px)] items-stretch lg:flex-1 min-h-0">
        {/* Left Column */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-2 lg:gap-[clamp(8px,1.1dvh,12px)] min-h-0 min-w-0">
          {/* Life Score + Time Focused */}
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 lg:gap-[clamp(8px,1.2dvh,12px)] shrink-0">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-1.5 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-3 lg:py-2.5 lg:px-3.5"
              >
                <div className="h-4 w-24 rounded bg-surface-container-high" />
                <div className="h-7 w-20 rounded-lg bg-surface-container-high" />
                <div className="h-1 w-full rounded-full bg-surface-container-high" />
              </div>
            ))}
          </div>

          {/* Daily Streak */}
          <div className="flex shrink-0 flex-col gap-1.5 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-3 lg:py-2.5 lg:px-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="h-4 w-24 rounded bg-surface-container-high" />
                <div className="h-4 w-16 rounded-full bg-surface-container-high" />
              </div>
              <div className="h-6 w-14 rounded-lg bg-surface-container-high" />
            </div>
            <div className="grid grid-cols-7 gap-2 pt-0.5">
              {Array.from({ length: 7 }).map((_, idx) => (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <div className="h-2.5 w-3 rounded bg-surface-container-high" />
                  <div className="h-2 w-2 rounded-full bg-surface-container-high" />
                </div>
              ))}
            </div>
          </div>

          {/* Expenses + Embedded Pocket Money */}
          <div className="flex flex-1 min-h-0 flex-col justify-between gap-2 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-3 lg:py-2.5 lg:px-3.5">
            <div className="flex items-center justify-between">
              <div className="h-4 w-20 rounded bg-surface-container-high" />
              <div className="h-6 w-6 rounded-full bg-surface-container-high" />
            </div>

            <div className="flex flex-col items-center justify-center gap-2 py-2">
              <div className="h-3.5 w-44 rounded bg-surface-container-high" />
              <div className="h-7 w-32 rounded-xl bg-surface-container-high" />
            </div>

            <div className="border-t border-outline-variant/30 pt-2 space-y-1.5">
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
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col min-h-0 min-w-0">
          <div className="flex h-full min-h-0 flex-1 flex-col justify-between gap-3 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-3.5 lg:p-4">
            <div className="flex flex-1 min-h-0 flex-col gap-2.5">
              <div className="flex shrink-0 items-center justify-between">
                <div className="h-5 w-16 rounded bg-surface-container-high" />
                <div className="h-5 w-20 rounded-full bg-surface-container-high" />
              </div>

              <div className="shrink-0 rounded-xl border border-outline-variant/30 bg-surface-container-low p-3.5 space-y-2.5">
                <div className="h-3 w-20 rounded bg-surface-container-high" />
                <div className="h-5 w-72 max-w-full rounded bg-surface-container-high" />
                <div className="h-8 w-36 rounded-xl bg-surface-container-high" />
              </div>

              <div className="flex-1 min-h-0 space-y-1.5 pt-1">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-9 w-full rounded-xl border border-outline-variant/30 bg-surface-container-low/70"
                  />
                ))}
              </div>
            </div>

            <div className="shrink-0 border-t border-outline-variant/30 pt-2 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="h-8 rounded-lg bg-surface-container-low" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom 4 Equal-Width, Equal-Height Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-[clamp(10px,1.4dvh,16px)] items-stretch shrink-0 min-h-0">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="flex h-full lg:h-[clamp(142px,20dvh,186px)] flex-col overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-outline-variant/30 px-3.5 py-2">
              <div className="h-4 w-24 rounded bg-surface-container-high" />
              <div className="h-6 w-6 rounded-full bg-surface-container-high" />
            </div>
            <div className="flex flex-1 min-h-0 flex-col gap-1.5 bg-surface-container-low/55 p-2.5 sm:p-3">
              <div className="flex-1 rounded-xl border border-outline-variant/30 bg-surface-container p-2.5" />
              {idx === 3 && (
                <div className="h-8 w-full shrink-0 rounded-xl border border-outline-variant/40 bg-surface-container-lowest" />
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
