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

function getCheerMessage(totalPomodoros: number): string {
  if (totalPomodoros >= 100) return "🎊 100回突破！もう立派なポモドーロマスターです！";
  if (totalPomodoros >= 90) return "✨ あと少しで100回！伝説の域に到達します！";
  if (totalPomodoros >= 80) return "🚀 80回達成！集中力が完全に習慣化していますね！";
  if (totalPomodoros >= 70) return "💪 70回突破！あなたの集中力は本物です！";
  if (totalPomodoros >= 60) return "🌟 60回達成！着実に積み上がっています！";
  if (totalPomodoros >= 50) return "🎯 50回の大台！ここまで来たら止まれない！";
  if (totalPomodoros >= 40) return "🔥 40回突破！集中の波に乗っていますね！";
  if (totalPomodoros >= 30) return "⚡ 30回達成！いい調子で続いています！";
  if (totalPomodoros >= 20) return "🌱 20回突破！集中の習慣が芽生えてきました！";
  if (totalPomodoros >= 10) return "👏 10回達成！最初の一歩を踏み出しました！";
  return "🍅 さあ、最初のポモドーロを始めましょう！";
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
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 via-orange-400 to-amber-400 p-6 shadow-lg shadow-orange-500/20 sm:p-8">
            <div className="absolute -top-8 -right-8 size-32 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-6 -left-6 size-24 rounded-full bg-white/10 blur-xl" />
            <div className="relative flex flex-col gap-5">
              <div className="grid grid-cols-2">
                {/* 日連続 */}
                <div className="flex items-center gap-4">
                  <div className="flex size-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm sm:size-20">
                    <PiFireBold className="size-9 text-white sm:size-11" />
                  </div>
                  <div>
                    <p className="text-5xl leading-none font-extrabold text-white tabular-nums sm:text-6xl">
                      {data.currentStreak}
                    </p>
                    <p className="mt-2 text-lg font-bold text-white sm:text-xl">日連続</p>
                  </div>
                </div>
                {/* 最長記録 */}
                <div className="flex items-center gap-4 border-l border-white/20 pl-6 sm:pl-10">
                  <div className="flex size-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm sm:size-20">
                    <PiTrophyBold className="size-9 text-white sm:size-11" />
                  </div>
                  <div>
                    <p className="text-5xl leading-none font-extrabold text-white tabular-nums sm:text-6xl">
                      {data.longestStreak}
                    </p>
                    <p className="mt-2 text-lg font-bold text-white sm:text-xl">最長記録</p>
                  </div>
                </div>
              </div>
              {/* 応援メッセージ */}
              <div className="rounded-xl bg-white/20 px-4 py-3 backdrop-blur-sm">
                <p className="text-base font-bold text-white">
                  {getCheerMessage(data.totalPomodoros)}
                </p>
              </div>
            </div>
          </div>

          {/* トータルの記録 */}
          <div className="flex flex-col gap-3">
            <h3 className="text-muted-foreground text-sm font-semibold tracking-widest uppercase">
              トータルの記録
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <StatCard
                icon={<PiLightningBold className="size-5 text-white" />}
                gradient="from-amber-50 to-white dark:from-amber-500/10 dark:to-card"
                iconBg="bg-amber-500"
                label="ポモドーロ"
                value={String(data.totalPomodoros)}
                unit="回"
              />
              <StatCard
                icon={<PiClockBold className="size-5 text-white" />}
                gradient="from-blue-50 to-white dark:from-blue-500/10 dark:to-card"
                iconBg="bg-blue-500"
                label="作業時間"
                value={formatMinutes(data.totalMinutes)}
              />
              <StatCard
                icon={<PiChartBarDuotone className="size-5 text-white" />}
                gradient="from-slate-50 to-white dark:from-slate-500/10 dark:to-card"
                iconBg="bg-slate-500"
                label="1日平均"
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
            <div className="grid grid-cols-3 gap-3">
              <StatCard
                icon={<PiTrendUpBold className="size-5 text-white" />}
                gradient="from-emerald-50 to-white dark:from-emerald-500/10 dark:to-card"
                iconBg="bg-emerald-500"
                label="ポモドーロ"
                value={String(data.thisWeek)}
                unit="回"
              />
              <StatCard
                icon={<PiClockBold className="size-5 text-white" />}
                gradient="from-blue-50 to-white dark:from-blue-500/10 dark:to-card"
                iconBg="bg-blue-500"
                label="作業時間"
                value={formatMinutes(data.thisWeek * 25)}
              />
              <StatCard
                icon={<PiTrophyBold className="size-5 text-white" />}
                gradient="from-purple-50 to-white dark:from-purple-500/10 dark:to-card"
                iconBg="bg-purple-500"
                label="最長連続"
                value={String(data.longestStreak)}
                unit="日"
              />
            </div>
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
