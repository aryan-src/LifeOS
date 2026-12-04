import '@/components/habits/habits-viewport.css';

export default function HabitsLoading() {
  return (
    <div
      data-purpose="habits-stage"
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
    >
      <div
        data-purpose="habits-viewport-container"
        className="flex w-full flex-col px-4 py-4 sm:px-6 lg:py-4 transition-colors"
      >
        <div
          data-purpose="habits-workspace"
          className="flex flex-col gap-3 min-w-0 animate-pulse"
        >
          {/* Header Skeleton */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="h-9 w-28 rounded-xl bg-surface-container" />
            <div className="h-9 w-28 rounded-full bg-surface-container" />
          </div>

          {/* 4 KPI Cards with Forest Green Header Skeleton */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                data-purpose="habits-kpi-card"
                className="flex flex-col overflow-hidden rounded-2xl border"
              >
                <div
                  data-purpose="habits-forest-header"
                  className="h-8 w-full"
                />
                <div className="h-14 px-4 py-3" />
              </div>
            ))}
          </div>

          {/* Middle 8/4 Two-Column Skeleton */}
          <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12">
            <div
              data-purpose="habits-empty-surface"
              className="lg:col-span-8 h-72 rounded-2xl border p-4"
            />
            <div
              data-purpose="consistency-map-card"
              className="lg:col-span-4 h-72 rounded-2xl border overflow-hidden"
            >
              <div data-purpose="habits-forest-header" className="h-11 w-full" />
            </div>
          </div>

          {/* Bottom Full-Width Streaks Skeleton */}
          <div
            data-purpose="streak-records-card"
            className="w-full h-28 rounded-2xl border overflow-hidden"
          >
            <div data-purpose="habits-forest-header" className="h-11 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
