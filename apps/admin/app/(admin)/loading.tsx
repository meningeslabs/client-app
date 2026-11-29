export default function AdminLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading admin data">
      <div className="skeleton-shimmer h-8 w-64 rounded" />
      <div className="skeleton-shimmer h-4 w-96 max-w-full rounded" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card-surface h-24 p-4">
            <div className="skeleton-shimmer h-3 w-20 rounded" />
            <div className="skeleton-shimmer mt-3 h-6 w-10 rounded" />
          </div>
        ))}
      </div>
      <div className="card-surface h-64 p-5">
        <div className="skeleton-shimmer h-4 w-32 rounded" />
        <div className="skeleton-shimmer mt-4 h-3 w-full rounded" />
        <div className="skeleton-shimmer mt-2 h-3 w-5/6 rounded" />
      </div>
    </div>
  );
}
