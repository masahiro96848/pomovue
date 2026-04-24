type Props = {
  completed: number;
  total: number;
  pomodoros: number;
};

export function TodayProgressSummary({ completed, total, pomodoros }: Props) {
  if (total === 0) return null;

  const allDone = completed === total;
  const percentage = Math.round((completed / total) * 100);

  return (
    <div className="border-border/60 bg-card flex items-center gap-3 rounded-xl border px-4 py-2 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span className="text-foreground text-sm font-bold">
          {completed}/{total}
        </span>
        <div className="bg-muted h-2.5 w-24 overflow-hidden rounded-full">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              allDone ? "bg-emerald-500" : "bg-gradient-to-r from-orange-400 to-amber-400"
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {pomodoros > 0 && (
        <span className="flex items-center gap-1 rounded-md bg-orange-500/10 px-1.5 py-0.5 text-sm font-bold text-orange-600">
          <span>&#x1F345;</span>
          {pomodoros}
        </span>
      )}

      {allDone && (
        <span className="flex items-center gap-1 text-sm font-bold text-emerald-600">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 6L9 17l-5-5" />
          </svg>
          Complete!
        </span>
      )}
    </div>
  );
}
