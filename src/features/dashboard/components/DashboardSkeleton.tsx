function Bone({ className }: { className?: string }) {
  return <div className={`bg-muted animate-pulse rounded ${className ?? ""}`} />;
}

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header skeleton */}
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2">
          <Bone className="h-7 w-40" />
          <Bone className="h-4 w-56" />
        </div>
        <div className="flex items-center gap-3">
          <Bone className="h-9 w-24 rounded-lg" />
          <Bone className="h-9 w-20 rounded-lg" />
        </div>
      </div>

      {/* Kanban columns skeleton */}
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 5 }, (_, colIdx) => (
          <div
            key={colIdx}
            className="bg-muted/30 flex w-[200px] flex-shrink-0 flex-col rounded-xl p-3"
          >
            <div className="mb-3 flex items-center gap-2">
              <Bone className="h-4 w-16" />
              <Bone className="h-5 w-6 rounded-full" />
            </div>
            {Array.from({ length: colIdx % 2 === 0 ? 3 : 2 }, (_, cardIdx) => (
              <div key={cardIdx} className="bg-card mb-2 rounded-lg border p-3">
                <Bone className="mb-2 h-3 w-20" />
                <Bone className="mb-1.5 h-4 w-full" />
                <Bone className="h-3 w-2/3" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
