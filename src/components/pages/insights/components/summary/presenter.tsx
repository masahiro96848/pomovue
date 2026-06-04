import {
  PiCalendarCheckBold,
  PiChartBarDuotone,
  PiClockBold,
  PiLightningBold,
  PiTrendUpBold,
} from "react-icons/pi";

import { formatMinutes } from "@shared/lib/date";

import { MonthlySummaryTable } from "./ui/MonthlySummaryTable";
import { StatCard } from "./ui/StatCard";
import { StreakHero } from "./ui/StreakHero";

import type { components } from "@external/api-client/generated/types";

type InsightsSummary = components["schemas"]["InsightsSummary"];

type Props = {
  data: InsightsSummary;
};

export const InsightsSummaryPresenter = ({ data }: Props) => {
  return (
    <div className="flex flex-col gap-8">
      <StreakHero
        currentStreak={data.currentStreak}
        longestStreak={data.longestStreak}
        totalPomodoros={data.totalPomodoros}
      />

      {/* トータルの記録 */}
      <div className="flex flex-col gap-3">
        <h3 className="text-muted-foreground text-sm font-semibold tracking-widest uppercase">
          トータルの記録
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard
            icon={<PiLightningBold className="size-4 text-white sm:size-5" />}
            gradient="from-amber-50 to-white dark:from-amber-500/10 dark:to-card"
            iconBg="bg-amber-500"
            label="ポモドーロ"
            value={String(data.totalPomodoros)}
            unit="回"
          />
          <StatCard
            icon={<PiClockBold className="size-4 text-white sm:size-5" />}
            gradient="from-blue-50 to-white dark:from-blue-500/10 dark:to-card"
            iconBg="bg-blue-500"
            label="作業時間"
            value={formatMinutes(data.totalMinutes)}
          />
          <StatCard
            icon={<PiChartBarDuotone className="size-4 text-white sm:size-5" />}
            gradient="from-slate-50 to-white dark:from-slate-500/10 dark:to-card"
            iconBg="bg-slate-500"
            label="稼働日平均"
            value={String(data.avgPerDay)}
            unit="回"
          />
        </div>
      </div>

      {/* 今週の記録 */}
      <div className="flex flex-col gap-3">
        <h3 className="text-muted-foreground text-sm font-semibold tracking-widest uppercase">
          今週の記録
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard
            icon={<PiTrendUpBold className="size-4 text-white sm:size-5" />}
            gradient="from-emerald-50 to-white dark:from-emerald-500/10 dark:to-card"
            iconBg="bg-emerald-500"
            label="ポモドーロ"
            value={String(data.thisWeek)}
            unit="回"
          />
          <StatCard
            icon={<PiClockBold className="size-4 text-white sm:size-5" />}
            gradient="from-blue-50 to-white dark:from-blue-500/10 dark:to-card"
            iconBg="bg-blue-500"
            label="作業時間"
            value={formatMinutes(data.thisWeekMinutes)}
          />
          <StatCard
            icon={<PiCalendarCheckBold className="size-4 text-white sm:size-5" />}
            gradient="from-purple-50 to-white dark:from-purple-500/10 dark:to-card"
            iconBg="bg-purple-500"
            label="稼働日数"
            value={String(data.thisWeekActiveDays)}
            unit="/ 7日"
          />
        </div>
      </div>

      {/* 月別サマリー */}
      {data.monthlySummary.length > 0 && (
        <div className="bg-card rounded-2xl border p-5 sm:p-6">
          <h3 className="text-foreground mb-4 text-base font-semibold">月別サマリー</h3>
          <MonthlySummaryTable data={data.monthlySummary} />
        </div>
      )}
    </div>
  );
};
