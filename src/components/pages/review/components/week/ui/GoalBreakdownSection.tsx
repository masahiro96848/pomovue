import { PiTargetBold, PiTimerDuotone } from "react-icons/pi";
import { Pie, PieChart } from "recharts";

import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@shared/components/ui/Chart";
import { formatMinutes } from "@shared/lib/date";

import { SectionCard } from "./SectionCard";

import type { components } from "@external/api-client/generated/types";
import type { ChartConfig } from "@shared/components/ui/Chart";

type GoalStat = components["schemas"]["WeekStats"]["byGoal"][number];

type GoalBreakdownSectionProps = {
  byGoal: GoalStat[];
};

const DEFAULT_GOAL_COLOR = "#a8a29e";

const chartConfig = {
  pomodoroCount: { label: "完了ポモ" },
} satisfies ChartConfig;

export const GoalBreakdownSection = ({ byGoal }: GoalBreakdownSectionProps) => {
  const totalPomodoros = byGoal.reduce((total, goal) => total + goal.pomodoroCount, 0);
  const chartData = byGoal.map((goal) => ({
    ...goal,
    fill: goal.goalColor ?? DEFAULT_GOAL_COLOR,
  }));

  return (
    <SectionCard
      title="ゴール別内訳"
      description="集中がどのゴールに向かったか"
      icon={<PiTargetBold className="size-4 text-white" />}
      iconBg="bg-teal-500"
    >
      {byGoal.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <div className="flex items-center gap-4">
          <ChartContainer
            config={chartConfig}
            className="aspect-square w-full max-w-[150px] shrink-0"
          >
            <PieChart>
              <ChartTooltip
                content={<ChartTooltipContent formatter={(value) => `${value} 回`} />}
              />
              <Pie
                data={chartData}
                dataKey="pomodoroCount"
                nameKey="goalName"
                innerRadius={42}
                outerRadius={62}
                paddingAngle={2}
                strokeWidth={2}
              />
              <text
                x="50%"
                y="47%"
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-foreground text-xl font-bold tabular-nums"
              >
                {totalPomodoros}
              </text>
              <text
                x="50%"
                y="61%"
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-muted-foreground text-[10px]"
              >
                pomo
              </text>
            </PieChart>
          </ChartContainer>

          <ul className="flex min-w-0 flex-1 flex-col gap-1.5">
            {byGoal.map((goal) => (
              <li key={goal.goalName} className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="inline-block size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: goal.goalColor ?? DEFAULT_GOAL_COLOR }}
                    aria-hidden
                  />
                  <span className="text-foreground truncate text-xs font-semibold">
                    {goal.goalName}
                  </span>
                </div>
                <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1 text-xs tabular-nums">
                  <PiTimerDuotone className="size-3" />
                  {goal.pomodoroCount} 回 / {formatMinutes(goal.totalMinutes)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </SectionCard>
  );
};
