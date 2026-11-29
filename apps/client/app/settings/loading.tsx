export default function SettingsLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading settings">
      <div className="skeleton-shimmer h-8 w-56 rounded" />
      <div className="skeleton-shimmer h-4 w-80 max-w-full rounded" />
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card-surface h-28 p-5">
            <div className="skeleton-shimmer h-4 w-32 rounded" />
            <div className="skeleton-shimmer mt-3 h-3 w-full rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
