"use client";

import { PiTimerDuotone } from "react-icons/pi";

import { formatMinutes } from "@shared/lib/date";

import { SectionCard } from "./SectionCard";

import type { GoalStat } from "../../types/review";

type GoalBreakdownSectionProps = {
  byGoal: GoalStat[];
};

const DEFAULT_GOAL_COLOR = "#6B7280";

export const GoalBreakdownSection = ({ byGoal }: GoalBreakdownSectionProps) => {
  const maxGoalCount = Math.max(...byGoal.map((g) => g.pomodoroCount), 1);

  return (
    <SectionCard title="ゴール別内訳">
      {byGoal.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <div className="flex flex-col gap-3">
          {byGoal.map((goal) => (
            <div key={goal.goalName} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-foreground font-medium">{goal.goalName}</span>
                </div>
                <span className="text-muted-foreground inline-flex items-center gap-1 tabular-nums">
                  <PiTimerDuotone className="size-3.5" />
                  {goal.pomodoroCount}回 / {formatMinutes(goal.totalMinutes)}
                </span>
              </div>
              <div className="bg-muted h-2 overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${(goal.pomodoroCount / maxGoalCount) * 100}%`,
                    backgroundColor: goal.goalColor ?? DEFAULT_GOAL_COLOR,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
};
