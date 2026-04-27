"use client";

import {
  PiChartBarDuotone,
  PiClockBold,
  PiFireBold,
  PiLightningBold,
  PiTrendUpBold,
  PiTrophyBold,
} from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";

import { ActivityCalendar } from "../ui/ActivityCalendar";

import type { InsightsData } from "../../types/insights";

type Props = {
  data: InsightsData | null;
  isLoading: boolean;
};

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function StatCard({
  icon,
  label,
  value,
  unit,
  gradient,
  iconBg,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit?: string;
  gradient: string;
  iconBg: string;
}) {
  return (
    <div className={`rounded-xl border bg-gradient-to-br px-4 py-4 ${gradient}`}>
      <div className="mb-3 flex items-center gap-2">
        <div className={`flex size-9 items-center justify-center rounded-full ${iconBg}`}>
          {icon}
        </div>
        <span className="text-muted-foreground text-[11px] font-medium">{label}</span>
      </div>
      <p className="text-foreground text-2xl leading-none font-bold tabular-nums">
        {value}
        {unit && <span className="text-muted-foreground ml-1 text-xs font-normal">{unit}</span>}
      </p>
    </div>
  );
}

export function InsightsDashboardPresenter({ data, isLoading }: Props) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <PageHeader englishLabel="Insights" title="あなたの記録" />

      {isLoading && <PageLoading />}

      {!isLoading && !data && (
        <EmptyState
          icon={<PiChartBarDuotone className="text-muted-foreground size-6" />}
          title="まだデータがありません"
          description="ポモドーロを3回以上記録すると、集中パターンが見えてきます。"
        />
      )}

      {!isLoading && data && (
        <div className="flex flex-col gap-6">
          <div className="from-primary/15 via-primary/5 to-background flex items-center gap-8 rounded-2xl bg-gradient-to-br p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <div className="bg-primary/20 flex size-14 items-center justify-center rounded-2xl sm:size-16">
                <PiFireBold className="text-primary size-7 sm:size-8" />
              </div>
              <div>
                <p className="text-foreground text-4xl leading-none font-extrabold tabular-nums sm:text-5xl">
                  {data.currentStreak}
                </p>
                <p className="text-muted-foreground mt-1 text-sm font-medium">日連続</p>
              </div>
            </div>
            <div className="bg-border/50 hidden h-12 w-px sm:block" />
            <div className="hidden items-center gap-3 sm:flex">
              <PiTrophyBold className="text-primary/60 size-5" />
              <div>
                <p className="text-foreground text-2xl leading-none font-bold tabular-nums">
                  {data.longestStreak}
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">最長記録</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              icon={<PiLightningBold className="size-5 text-white" />}
              gradient="from-amber-50 to-white dark:from-amber-500/10 dark:to-card"
              iconBg="bg-amber-500"
              label="合計"
              value={String(data.totalPomodoros)}
              unit="回"
            />
            <StatCard
              icon={<PiClockBold className="size-5 text-white" />}
              gradient="from-blue-50 to-white dark:from-blue-500/10 dark:to-card"
              iconBg="bg-blue-500"
              label="合計時間"
              value={formatMinutes(data.totalMinutes)}
            />
            <StatCard
              icon={<PiTrendUpBold className="size-5 text-white" />}
              gradient="from-emerald-50 to-white dark:from-emerald-500/10 dark:to-card"
              iconBg="bg-emerald-500"
              label="今週"
              value={String(data.thisWeek)}
              unit="回"
            />
            <StatCard
              icon={<PiFireBold className="size-5 text-white" />}
              gradient="from-orange-50 to-white dark:from-primary/10 dark:to-card"
              iconBg="bg-primary"
              label="今月"
              value={String(data.thisMonth)}
              unit="回"
            />
          </div>

          <div className="flex items-center justify-between px-1">
            <div className="flex items-baseline gap-2">
              <span className="text-muted-foreground text-xs font-medium">1日平均</span>
              <span className="text-foreground text-lg font-bold tabular-nums">
                {data.avgPerDay}
              </span>
              <span className="text-muted-foreground text-xs">回</span>
            </div>
            {data.bestDay && (
              <div className="flex items-baseline gap-2">
                <span className="text-muted-foreground text-xs font-medium">ベストデー</span>
                <span className="text-foreground text-lg font-bold tabular-nums">
                  {data.bestDay.count}
                </span>
                <span className="text-muted-foreground text-xs">
                  回 ({formatDate(data.bestDay.date)})
                </span>
              </div>
            )}
          </div>

          <div className="bg-card rounded-2xl border p-5 sm:p-6">
            <h3 className="text-foreground mb-5 text-base font-semibold">アクティビティ</h3>
            <ActivityCalendar data={data.calendar} />
          </div>
        </div>
      )}
    </div>
  );
}
