import React from 'react';

export default function FinancesLoading() {
  return (
    <div className="flex w-full flex-1 flex-col bg-surface transition-colors animate-pulse">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-space-md py-space-xl sm:px-space-lg lg:px-margin">
        {/* Header Skeleton */}
        <div className="mb-2 flex w-full flex-col justify-between gap-4 border-b border-outline-variant/40 pb-4 md:flex-row md:items-center">
          <div className="h-10 w-40 rounded-lg bg-surface-container-high" />
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="h-10 w-40 rounded-xl bg-surface-container-high" />
            <div className="h-10 w-28 rounded-xl bg-surface-container-high" />
            <div className="h-10 w-32 rounded-xl bg-surface-container-high" />
            <div className="h-10 w-10 rounded-xl bg-surface-container-high" />
          </div>
        </div>

        {/* 3-Column Bento Grid Skeleton (3 / 5 / 4) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-[360px] rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-5 lg:col-span-3" />
          <div className="h-[360px] rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-5 lg:col-span-5" />
          <div className="h-[360px] rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-5 lg:col-span-4" />
        </div>

        <hr className="border-t border-outline-variant/40" />

        {/* Monthly Spending Table Skeleton */}
        <div className="flex min-h-[420px] flex-col gap-3 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-5">
          <div className="h-10 rounded-lg bg-surface-container-low" />
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="flex h-12 items-center justify-between rounded-lg bg-surface-container-low/40 px-4"
            >
              <div className="h-4 w-24 rounded bg-surface-container-high" />
              <div className="h-4 w-48 rounded bg-surface-container-high" />
              <div className="h-4 w-20 rounded bg-surface-container-high" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}