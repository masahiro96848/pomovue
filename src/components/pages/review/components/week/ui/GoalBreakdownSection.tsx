import { PiTimerDuotone } from "react-icons/pi";

import { formatMinutes } from "@shared/lib/date";

import { SectionCard } from "./SectionCard";

import type { components } from "@external/api-client/generated/types";

type GoalStat = components["schemas"]["WeekStats"]["byGoal"][number];

type GoalBreakdownSectionProps = {
  byGoal: GoalStat[];
};

const DEFAULT_GOAL_COLOR = "#6B7280";

export const GoalBreakdownSection = ({ byGoal }: GoalBreakdownSectionProps) => {
  return (
    <SectionCard title="ゴール別内訳">
      {byGoal.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <ul className="divide-border/60 flex flex-col divide-y">
          {byGoal.map((goal) => (
            <li key={goal.goalName} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="inline-block size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: goal.goalColor ?? DEFAULT_GOAL_COLOR }}
                  aria-hidden
                />
                <span className="text-foreground truncate text-sm font-medium">
                  {goal.goalName}
                </span>
              </div>
              <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1 text-sm tabular-nums">
                <PiTimerDuotone className="size-3.5" />
                {goal.pomodoroCount} 回 / {formatMinutes(goal.totalMinutes)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
};
