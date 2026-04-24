function Bone({ className }: { className?: string }) {
  return (
    <div className={`bg-muted relative overflow-hidden rounded ${className ?? ""}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    </div>
  );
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
          <Bone className="h-9 w-32 rounded-xl" />
          <Bone className="h-9 w-28 rounded-xl" />
        </div>
      </div>

      {/* Kanban columns skeleton */}
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 5 }, (_, colIdx) => {
          const isToday = colIdx === 0;
          const isDone = colIdx === 1;
          return (
            <div
              key={colIdx}
              className={`flex w-[200px] flex-shrink-0 flex-col overflow-hidden rounded-xl border bg-white shadow-sm ${
                isToday ? "border-orange-200" : isDone ? "border-emerald-200" : "border-border/60"
              }`}
            >
              <div
                className={`px-3 py-3 ${isToday ? "bg-gradient-to-r from-orange-500 to-amber-400" : isDone ? "bg-gradient-to-r from-emerald-500 to-teal-400" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <Bone className={`h-4 w-16 ${isToday || isDone ? "!bg-white/30" : ""}`} />
                  <Bone
                    className={`h-5 w-6 rounded-full ${isToday || isDone ? "!bg-white/20" : ""}`}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2 p-2">
                {Array.from({ length: colIdx % 2 === 0 ? 3 : 2 }, (_, cardIdx) => (
                  <div
                    key={cardIdx}
                    className="border-border/40 rounded-xl border bg-white p-3 shadow-sm"
                    style={{
                      borderLeftWidth: 3,
                      borderLeftColor: `hsl(${(colIdx * 60 + cardIdx * 30) % 360}, 70%, 60%)`,
                    }}
                  >
                    <Bone className="mb-2 h-3 w-20" />
                    <Bone className="mb-1.5 h-4 w-full" />
                    <Bone className="h-3 w-2/3" />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
