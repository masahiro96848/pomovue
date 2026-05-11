"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { SectionCard } from "./SectionCard";

import type { DayOfWeekStat } from "../../types/review";

type DailyPomodoroSectionProps = {
  byDayOfWeek: DayOfWeekStat[];
};

export const DailyPomodoroSection = ({ byDayOfWeek }: DailyPomodoroSectionProps) => {
  return (
    <SectionCard title="曜日別ポモドーロ数">
      {byDayOfWeek.every((d) => d.count === 0) ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <div className="h-56">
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
  );
};
