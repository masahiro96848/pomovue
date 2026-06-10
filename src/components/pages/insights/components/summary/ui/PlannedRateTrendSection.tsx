import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@shared/components/ui/Chart";

import type { components } from "@external/api-client/generated/types";
import type { ChartConfig } from "@shared/components/ui/Chart";

type WeeklyReportWeek = components["schemas"]["WeeklyReportWeek"];

type Props = {
  weeks: WeeklyReportWeek[];
};

const chartConfig = {
  rate: { label: "予定消化率", color: "var(--chart-1)" },
} satisfies ChartConfig;

const toShortLabel = (weekStartDate: string): string =>
  `${Number(weekStartDate.slice(5, 7))}/${Number(weekStartDate.slice(8, 10))}`;

/** 予定消化率（実績ポモ ÷ 見積ポモ）の週次推移。計画のない週は欠測として線を繋ぐ */
export const PlannedRateTrendSection = ({ weeks }: Props) => {
  const data = weeks.map((week) => ({
    week: toShortLabel(week.weekStartDate),
    rate:
      week.plannedPomodoros > 0
        ? Math.round((week.plannedDonePomodoros / week.plannedPomodoros) * 100)
        : null,
  }));
  const hasAnyPlan = data.some((point) => point.rate !== null);

  return (
    <section className="bg-card rounded-2xl border p-5 sm:p-6">
      <h3 className="text-foreground mb-1 text-base font-semibold">予定消化率の推移</h3>
      <p className="text-muted-foreground mb-4 text-xs">
        実績ポモ ÷ 見積ポモ（/plan で立てた計画の質）。計画のない週は欠測扱い
      </p>
      {hasAnyPlan ? (
        <ChartContainer config={chartConfig} className="aspect-[3/1] w-full">
          <LineChart data={data} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} domain={[0, "auto"]} />
            <ChartTooltip content={<ChartTooltipContent formatter={(value) => `${value}%`} />} />
            <Line
              dataKey="rate"
              type="monotone"
              stroke="var(--color-rate)"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "var(--color-rate)" }}
              connectNulls
            />
          </LineChart>
        </ChartContainer>
      ) : (
        <p className="text-muted-foreground py-8 text-center text-sm">
          この期間に見積つきの計画がありません。/plan でタスクに見積を入れて配置すると表示されます。
        </p>
      )}
    </section>
  );
};
