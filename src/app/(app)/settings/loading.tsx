import '@/components/settings/settings-viewport.css';

export default function SettingsLoading() {
  return (
    <div
      data-purpose="settings-stage"
      className="mx-auto flex w-full max-w-[1440px] flex-col justify-start font-sans antialiased"
    >
      <div
        data-purpose="settings-viewport-container"
        className="flex w-full flex-col p-3 md:p-4 lg:px-6 lg:pt-4 lg:pb-8 transition-colors"
      >
        <div
          data-purpose="settings-workspace"
          className="flex flex-col gap-4 min-w-0 pb-0 animate-pulse"
        >
          {/* Header Skeleton */}
          <div className="flex w-full flex-col justify-between gap-4 pt-1 pb-1 md:flex-row md:items-center">
            <div className="h-9 w-36 rounded-xl bg-surface-container" />
            <div className="h-9 w-32 rounded-xl bg-surface-container" />
          </div>

          {/* 12-Col Bento Grid */}
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
            <div
              data-purpose="settings-section-card"
              className="h-64 w-full rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 lg:col-span-7"
            />
            <div
              data-purpose="settings-section-card"
              className="h-64 w-full rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 lg:col-span-5"
            />
            <div
              data-purpose="settings-section-card"
              className="h-52 w-full rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 lg:col-span-12"
            />
            <div
              data-purpose="settings-section-card"
              className="h-56 w-full rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 lg:col-span-12"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
