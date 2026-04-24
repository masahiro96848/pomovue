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
    <div className="flex items-center gap-3">
      {/* Progress bar + text */}
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-sm">
          {completed}/{total} 完了
        </span>
        <div className="bg-muted h-2 w-20 overflow-hidden rounded-full">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              allDone ? "bg-emerald-500" : "bg-primary"
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Pomodoro count */}
      {pomodoros > 0 && (
        <span className="text-muted-foreground flex items-center gap-0.5 text-sm">
          <span className="text-orange-500">&#x1F345;</span>
          {pomodoros}
        </span>
      )}

      {/* All done indicator */}
      {allDone && (
        <span className="flex items-center gap-1 text-sm font-medium text-emerald-600">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 6L9 17l-5-5" />
          </svg>
          All Done!
        </span>
      )}
    </div>
  );
}
