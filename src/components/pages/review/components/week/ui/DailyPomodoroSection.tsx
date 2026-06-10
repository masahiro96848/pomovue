import { PiChartBarBold } from "react-icons/pi";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from "recharts";

import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@shared/components/ui/Chart";

import { SectionCard } from "./SectionCard";

import type { components } from "@external/api-client/generated/types";
import type { ChartConfig } from "@shared/components/ui/Chart";

type DayOfWeekStat = components["schemas"]["WeekStats"]["byDayOfWeek"][number];

type DailyPomodoroSectionProps = {
  byDayOfWeek: DayOfWeekStat[];
};

const chartConfig = {
  count: { label: "完了ポモ", color: "var(--chart-1)" },
} satisfies ChartConfig;

// ピーク日はブランド色、それ以外は淡色で「山」を強調する
const PEAK_FILL = "var(--chart-1)";
const BASE_FILL = "color-mix(in srgb, var(--chart-1) 35%, var(--color-background))";

export const DailyPomodoroSection = ({ byDayOfWeek }: DailyPomodoroSectionProps) => {
  const isEmpty = byDayOfWeek.every((day) => day.count === 0);
  const maxCount = Math.max(...byDayOfWeek.map((day) => day.count), 0);

  return (
    <SectionCard
      title="曜日別ポモドーロ数"
      description="どの曜日に集中が乗ったか"
      icon={<PiChartBarBold className="size-4 text-white" />}
      iconBg="bg-orange-500"
    >
      {isEmpty ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <ChartContainer config={chartConfig} className="aspect-[2/1] w-full">
          <BarChart data={byDayOfWeek} margin={{ top: 20, right: 4, left: -28, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11 }}
              allowDecimals={false}
            />
            <ChartTooltip content={<ChartTooltipContent formatter={(value) => `${value} 回`} />} />
            <Bar dataKey="count" radius={[6, 6, 2, 2]}>
              <LabelList
                dataKey="count"
                position="top"
                className="fill-foreground"
                fontSize={11}
                fontWeight={700}
              />
              {byDayOfWeek.map((day) => (
                <Cell
                  key={day.day}
                  fill={day.count === maxCount && day.count > 0 ? PEAK_FILL : BASE_FILL}
                />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      )}
    </SectionCard>
  );
};
