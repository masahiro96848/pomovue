function Bone({ className }: { className?: string }) {
  return (
    <div className={`bg-muted relative overflow-hidden rounded ${className ?? ""}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    </div>
  );
}

function CardSkeleton({ hue }: { hue: number }) {
  return (
    <div
      className="rounded-lg border bg-white p-2 shadow-sm"
      style={{ borderLeftWidth: 3, borderLeftColor: `hsl(${hue}, 70%, 60%)` }}
    >
      <div className="flex items-start gap-1.5">
        <Bone className="mt-0.5 size-4 rounded-full" />
        <div className="min-w-0 flex-1">
          <Bone className="mb-1.5 h-3.5 w-full" />
          <Bone className="h-3 w-2/3" />
        </div>
      </div>
    </div>
  );
}

function ColumnSkeleton({
  variant,
  cardCount,
}: {
  variant: "today" | "done" | "day";
  cardCount: number;
}) {
  const bg =
    variant === "today"
      ? "bg-orange-50/40"
      : variant === "done"
        ? "bg-emerald-50/20"
        : "bg-white";

  return (
    <div className={`border-border/50 flex min-w-0 flex-1 flex-col border-r last:border-r-0 ${bg}`}>
      <div
        className={`px-3 py-2.5 ${
          variant === "today"
            ? "bg-gradient-to-r from-orange-500 to-amber-400"
            : variant === "done"
              ? "bg-gradient-to-r from-emerald-500 to-teal-400"
              : "border-border/50 border-b"
        }`}
      >
        <div className="flex items-center gap-2">
          <Bone
            className={`h-4 w-14 ${variant === "today" || variant === "done" ? "!bg-white/30" : ""}`}
          />
          <Bone
            className={`h-5 w-6 rounded-full ${variant === "today" || variant === "done" ? "!bg-white/20" : ""}`}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5 p-2">
        {Array.from({ length: cardCount }, (_, i) => (
          <CardSkeleton key={i} hue={(i * 60 + (variant === "done" ? 150 : 30)) % 360} />
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="flex h-screen flex-col">
      {/* Header skeleton */}
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div className="flex flex-col gap-2">
          <Bone className="h-7 w-40" />
          <Bone className="h-4 w-48" />
        </div>
        <Bone className="h-9 w-28 rounded-xl" />
      </div>

      {/* Columns skeleton */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <ColumnSkeleton variant="today" cardCount={3} />
        <ColumnSkeleton variant="done" cardCount={2} />
        <ColumnSkeleton variant="day" cardCount={2} />
        <ColumnSkeleton variant="day" cardCount={1} />
        <ColumnSkeleton variant="day" cardCount={0} />
      </div>
    </div>
  );
}
