"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { DayFocus, HourFocus } from "../types";

type FocusAnalysisChartProps = {
  byHour: HourFocus[];
  byDayOfWeek: DayFocus[];
};

export function FocusAnalysisChart({ byHour, byDayOfWeek }: FocusAnalysisChartProps) {
  const hasHourData = byHour.length > 0;
  const hasDayData = byDayOfWeek.length > 0;

  if (!hasHourData && !hasDayData) {
    return <p className="text-muted-foreground py-8 text-center text-sm">データがありません</p>;
  }

  const hourData = byHour.map((h) => ({
    label: `${h.hour}時`,
    highRate: h.highRate,
    count: h.count,
  }));

  const dayData = byDayOfWeek.map((d) => ({
    label: d.day,
    highRate: d.highRate,
    count: d.count,
  }));

  return (
    <div className="flex flex-col gap-6">
      {/* 時間帯別 */}
      {hasHourData && (
        <div>
          <h4 className="text-muted-foreground mb-2 text-xs font-semibold uppercase">
            時間帯別の高集中率
          </h4>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, "高集中率"]}
                  contentStyle={{ fontSize: 12 }}
                />
                <Bar dataKey="highRate" fill="#ef4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 曜日別 */}
      {hasDayData && (
        <div>
          <h4 className="text-muted-foreground mb-2 text-xs font-semibold uppercase">
            曜日別の高集中率
          </h4>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dayData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, "高集中率"]}
                  contentStyle={{ fontSize: 12 }}
                />
                <Bar dataKey="highRate" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
