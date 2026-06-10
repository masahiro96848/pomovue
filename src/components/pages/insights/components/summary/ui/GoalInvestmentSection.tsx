import type { components } from "@external/api-client/generated/types";

type GoalInvestment = components["schemas"]["GoalInvestment"];

type Props = {
  goals: GoalInvestment[];
};

// ゴールが増えても一覧性を保つため、直近の投資が活発な順に上位だけ見せて残りは折りたたむ
const VISIBLE_GOALS_LIMIT = 5;

const buildForecast = (goal: GoalInvestment): string => {
  if (goal.estimatedTotalPomodoros === 0) return "見積つきタスクがありません";
  const remaining = goal.estimatedTotalPomodoros - goal.donePomodoros;
  if (remaining <= 0) return "見積分はすべて消化済み";
  if (goal.recentWeeklyPace <= 0) return "直近 4 週の投資ゼロ — 来週の計画に入れてみては？";
  const weeksToFinish = Math.ceil(remaining / goal.recentWeeklyPace);
  return `直近 4 週ペース（${goal.recentWeeklyPace} pomo/週）なら あと ${weeksToFinish} 週で達成`;
};

const GoalRow = ({ goal }: { goal: GoalInvestment }) => {
  const progressPercent =
    goal.estimatedTotalPomodoros > 0
      ? Math.min(Math.round((goal.donePomodoros / goal.estimatedTotalPomodoros) * 100), 100)
      : 0;
  return (
    <div className="border-border/70 border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
      <div className="mb-1.5 flex items-baseline gap-2 text-sm">
        <span
          className="inline-block size-2 shrink-0 self-center rounded-full"
          style={{ backgroundColor: goal.goalColor ?? "var(--color-muted-foreground)" }}
        />
        <span className="text-foreground min-w-0 truncate font-bold">{goal.goalName}</span>
        <span className="text-foreground ml-auto shrink-0 text-[13px] font-bold tabular-nums">
          {goal.donePomodoros}
          {goal.estimatedTotalPomodoros > 0 && (
            <span className="text-muted-foreground font-semibold">
              {" "}
              / {goal.estimatedTotalPomodoros} pomo（{progressPercent}%）
            </span>
          )}
        </span>
      </div>
      <div className="bg-muted h-2.5 overflow-hidden rounded-full">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${progressPercent}%`,
            backgroundColor: goal.goalColor ?? "var(--color-chart-1)",
          }}
        />
      </div>
      <p className="text-muted-foreground mt-1.5 text-xs">{buildForecast(goal)}</p>
    </div>
  );
};

/** ゴール別の累積投資（累積完了 / 見積合計）と達成予測。直近の投資が活発な順 */
export const GoalInvestmentSection = ({ goals }: Props) => {
  if (goals.length === 0) return null;

  const sortedGoals = [...goals].sort(
    (a, b) => b.recentWeeklyPace - a.recentWeeklyPace || b.donePomodoros - a.donePomodoros,
  );
  const visibleGoals = sortedGoals.slice(0, VISIBLE_GOALS_LIMIT);
  const hiddenGoals = sortedGoals.slice(VISIBLE_GOALS_LIMIT);

  return (
    <section className="bg-card rounded-2xl border p-5 sm:p-6">
      <h3 className="text-foreground mb-1 text-base font-semibold">ゴール別 累積投資と達成予測</h3>
      <p className="text-muted-foreground mb-4 text-xs">
        累積完了ポモ / ゴール配下タスクの見積合計。直近の投資が活発な順・予測は直近 4 週の平均ペース
      </p>
      <div className="flex flex-col">
        {visibleGoals.map((goal) => (
          <GoalRow key={goal.goalId} goal={goal} />
        ))}
      </div>
      {hiddenGoals.length > 0 && (
        <details className="mt-3">
          <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-semibold select-none">
            ほか {hiddenGoals.length} 件のゴールを表示
          </summary>
          <div className="mt-2 flex flex-col">
            {hiddenGoals.map((goal) => (
              <GoalRow key={goal.goalId} goal={goal} />
            ))}
          </div>
        </details>
      )}
    </section>
  );
};
