import type { GoalDistribution } from "../types";

type GoalDistributionChartProps = {
  data: GoalDistribution[];
};

const DEFAULT_COLOR = "#6B7280";

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
}

export function GoalDistributionChart({ data }: GoalDistributionChartProps) {
  if (data.length === 0) {
    return <p className="text-muted-foreground py-8 text-center text-sm">データがありません</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {data.map((goal) => (
        <div key={goal.goalName} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: goal.goalColor ?? DEFAULT_COLOR }}
              />
              <span className="text-foreground font-medium">{goal.goalName}</span>
            </div>
            <div className="text-muted-foreground flex items-center gap-2 tabular-nums">
              <span>{goal.percentage}%</span>
              <span className="text-xs">({formatMinutes(goal.totalMinutes)})</span>
            </div>
          </div>
          <div className="bg-muted h-2.5 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${goal.percentage}%`,
                backgroundColor: goal.goalColor ?? DEFAULT_COLOR,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
