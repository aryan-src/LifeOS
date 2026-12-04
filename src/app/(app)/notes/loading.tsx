import '@/components/notes/notes-viewport.css';

export default function NotesLoading() {
  return (
    <div
      data-purpose="notes-stage"
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
    >
      <div
        data-purpose="notes-viewport-container"
        className="flex w-full flex-col px-4 py-4 sm:px-6 lg:py-4 transition-colors"
      >
        <div
          data-purpose="notes-two-pane-view"
          className="flex flex-col gap-4 min-w-0 animate-pulse"
        >
          {/* Page Header Row Skeleton */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="h-9 w-28 rounded-xl bg-surface-container" />
            <div className="flex items-center gap-2">
              <div className="h-9 w-28 rounded-full bg-surface-container" />
              <div className="h-9 w-28 rounded-full bg-surface-container" />
            </div>
          </div>

          {/* Two-Column Split Skeleton (4 / 8 Stitch Layout) */}
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-3 lg:col-span-4">
              <div
                data-purpose="notes-search-bar"
                className="h-9 w-full rounded-full border"
              />
              <div className="flex gap-2">
                <div className="h-6 w-24 rounded-full bg-surface-container" />
              </div>
              {[1, 2].map((i) => (
                <div
                  key={i}
                  data-purpose="notes-stream-card"
                  className="h-28 w-full rounded-2xl border p-4"
                />
              ))}
            </div>
            <div className="lg:col-span-8 flex flex-col">
              <div
                data-purpose="notes-detail-card"
                className="flex-1 lg:min-h-[540px] w-full rounded-2xl border p-5 sm:p-6"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
