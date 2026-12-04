import '@/components/finances/finances-viewport.css';

export default function FinancesLoading() {
  return (
    <div
      data-purpose="finances-stage"
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
    >
      <div
        data-purpose="finances-viewport-container"
        className="flex w-full flex-col px-4 py-4 sm:px-6 lg:py-4 transition-colors"
      >
        <div
          data-purpose="finances-workspace"
          className="flex w-full flex-col gap-5 min-w-0 animate-pulse"
        >
          {/* Header Skeleton */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="h-9 w-36 rounded-xl bg-surface-container" />
            <div className="flex flex-wrap items-center gap-2">
              <div className="h-9 w-36 rounded-full bg-surface-container" />
              <div className="h-9 w-28 rounded-full bg-surface-container" />
              <div className="h-9 w-28 rounded-full bg-surface-container" />
              <div className="h-9 w-9 rounded-full bg-surface-container" />
            </div>
          </div>

          {/* 3-Column Bento Analytics Skeleton (3 / 5 / 4 cols with Forest Header) */}
          <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12">
            <div
              data-purpose="expenses-summary-section"
              className="h-72 rounded-2xl border overflow-hidden lg:col-span-3"
            >
              <div data-purpose="expenses-forest-header" className="h-9 w-full" />
            </div>
            <div
              data-purpose="expenses-pace-chart"
              className="h-72 rounded-2xl border overflow-hidden lg:col-span-5"
            >
              <div data-purpose="expenses-forest-header" className="h-9 w-full" />
            </div>
            <div
              data-purpose="category-breakdown-card"
              className="h-72 rounded-2xl border overflow-hidden lg:col-span-4"
            >
              <div data-purpose="expenses-forest-header" className="h-9 w-full" />
            </div>
          </div>

          {/* Recent Expenses Table Card Skeleton */}
          <div
            data-purpose="ledger-table-wrapper"
            className="h-96 w-full rounded-2xl border overflow-hidden"
          >
            <div data-purpose="expenses-forest-header" className="h-10 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
