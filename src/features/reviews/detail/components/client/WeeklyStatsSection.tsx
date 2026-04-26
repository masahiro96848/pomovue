"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { SectionCard } from "./SectionCard";

import type { DayOfWeekStat, GoalStat } from "../../../types/review";

type WeeklyStatsSectionProps = {
  byDayOfWeek: DayOfWeekStat[];
  byGoal: GoalStat[];
};

const DEFAULT_GOAL_COLOR = "#6B7280";

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
}

export function WeeklyStatsSection({ byDayOfWeek, byGoal }: WeeklyStatsSectionProps) {
  const maxGoalCount = Math.max(...byGoal.map((g) => g.pomodoroCount), 1);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SectionCard title="曜日別ポモドーロ数">
        {byDayOfWeek.every((d) => d.count === 0) ? (
          <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
        ) : (
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byDayOfWeek} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Bar dataKey="count" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>

      <SectionCard title="ゴール別内訳">
        {byGoal.length === 0 ? (
          <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
        ) : (
          <div className="flex flex-col gap-3">
            {byGoal.map((goal) => (
              <div key={goal.goalName} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: goal.goalColor ?? DEFAULT_GOAL_COLOR }}
                    />
                    <span className="text-foreground font-medium">{goal.goalName}</span>
                  </div>
                  <span className="text-muted-foreground tabular-nums">
                    x{goal.pomodoroCount} / {formatMinutes(goal.totalMinutes)}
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
    </div>
  );
}
