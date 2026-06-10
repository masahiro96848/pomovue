import { PiFlagCheckeredBold } from "react-icons/pi";
import { Link } from "react-router";

import { cn } from "@shared/lib/utils";

import { SectionCard } from "./SectionCard";

import type { components } from "@external/api-client/generated/types";

type WeekPlanSummary = components["schemas"]["WeekPlanSummary"];
type GoalPlan = WeekPlanSummary["byGoal"][number];

type Props = {
  planSummary: WeekPlanSummary | null;
};

const DEFAULT_GOAL_COLOR = "#a8a29e";

const getResult = (percent: number): { symbol: string; toneClass: string } => {
  if (percent >= 100) return { symbol: "✓", toneClass: "text-emerald-600 dark:text-emerald-400" };
  if (percent >= 50) return { symbol: "△", toneClass: "text-amber-600 dark:text-amber-400" };
  return { symbol: "✕", toneClass: "text-red-600 dark:text-red-400" };
};

const GoalRow = ({ goal }: { goal: GoalPlan }) => {
  const percent =
    goal.plannedPomodoros > 0 ? Math.round((goal.donePomodoros / goal.plannedPomodoros) * 100) : 0;
  const result = getResult(percent);
  const goalColor = goal.goalColor ?? DEFAULT_GOAL_COLOR;

  return (
    <div className="flex items-center gap-3 py-2 text-sm">
      <span className="flex w-28 min-w-0 shrink-0 items-center gap-1.5 font-bold">
        <span
          className="inline-block size-2 shrink-0 rounded-full"
          style={{ backgroundColor: goalColor }}
        />
        <span className="truncate">{goal.goalName}</span>
      </span>
      <div className="bg-muted h-3.5 min-w-0 flex-1 overflow-hidden rounded">
        <div
          className="h-full rounded-l transition-all"
          style={{ width: `${Math.min(percent, 100)}%`, backgroundColor: goalColor }}
        />
      </div>
      <span
        className={cn(
          "w-24 shrink-0 text-right text-[13px] font-bold tabular-nums",
          result.toneClass,
        )}
      >
        {goal.donePomodoros}/{goal.plannedPomodoros} {result.symbol} {percent}%
      </span>
    </div>
  );
};

/**
 * 計画 vs 実績（ゴール別の弾丸グラフ）。計画 = その週に /plan で置いた見積、
 * 実績 = 計画タスクを週内に実行した完了ポモ。Plan→Do→Review ループの答え合わせ。
 */
export const PlanVsActualSection = ({ planSummary }: Props) => {
  const hasPlans = planSummary !== null && planSummary.byGoal.length > 0;

  return (
    <SectionCard
      title="計画 vs 実績"
      description="/plan で立てた計画をどれだけ実行できたか（ゴール別）"
      icon={<PiFlagCheckeredBold className="size-4 text-white" />}
      iconBg="bg-emerald-500"
    >
      {hasPlans ? (
        <div className="flex flex-col">
          {planSummary.byGoal.map((goal) => (
            <GoalRow key={`${goal.goalName}-${goal.goalColor ?? ""}`} goal={goal} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <p className="text-muted-foreground text-sm">この週は見積つきの計画がありません。</p>
          <Link
            to="/plan"
            className="text-primary text-sm font-bold transition-opacity hover:opacity-80"
          >
            来週の計画を立ててみましょう →
          </Link>
        </div>
      )}
    </SectionCard>
  );
};
