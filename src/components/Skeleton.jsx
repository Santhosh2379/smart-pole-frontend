/**
 * Reusable skeleton loaders matching the dark command-center surfaces.
 */

export function SkeletonBox({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-[#1A2235] border border-[#2A3550]/60 ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading live dashboard">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="cmd-card p-6 space-y-4">
            <SkeletonBox className="h-4 w-32" />
            <SkeletonBox className="h-10 w-24" />
            <SkeletonBox className="h-3 w-40" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 cmd-card p-6 space-y-5">
          <SkeletonBox className="h-6 w-48" />
          <SkeletonBox className="h-16 w-full" />
          <SkeletonBox className="h-16 w-full" />
          <SkeletonBox className="h-12 w-full" />
        </div>
        <div className="lg:col-span-7 cmd-card p-6 space-y-4">
          <SkeletonBox className="h-6 w-44" />
          <SkeletonBox className="h-72 w-full" />
        </div>
      </div>

      <div className="cmd-card p-6">
        <SkeletonBox className="h-64 w-full" />
      </div>
    </div>
  );
}

export function HistoryTableSkeleton({ rows = 6 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading emergency history">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="cmd-card p-4 flex flex-col sm:flex-row sm:items-center gap-4"
        >
          <SkeletonBox className="h-14 w-24 shrink-0" />
          <div className="flex-1 space-y-2">
            <SkeletonBox className="h-4 w-48" />
            <SkeletonBox className="h-3 w-72 max-w-full" />
          </div>
          <SkeletonBox className="h-8 w-24 shrink-0" />
        </div>
      ))}
    </div>
  );
}
