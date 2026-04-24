"use client";

import { useEffect, useRef, useState } from "react";
import {
  PiChartBarDuotone,
  PiClockBold,
  PiFireBold,
  PiLightningBold,
  PiTrendUpBold,
  PiTrophyBold,
} from "react-icons/pi";
import { toast } from "sonner";

import { ActivityCalendar } from "./components/ActivityCalendar";
import { fetchInsights } from "./fetchers/fetchInsights";

import type { InsightsData } from "./types";

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function InsightsPage() {
  const [data, setData] = useState<InsightsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const versionRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const version = ++versionRef.current;
    fetchInsights()
      .then((d) => {
        if (!cancelled && versionRef.current === version) {
          setData(d);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled && versionRef.current === version) {
          setIsLoading(false);
          toast.error("データの取得に失敗しました");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      {/* ヘッダー */}
      <div className="mb-8">
        <p className="text-muted-foreground mb-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
          Insights
        </p>
        <h1 className="text-foreground text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
          あなたの記録
        </h1>
      </div>

      {isLoading && (
        <div className="text-muted-foreground py-12 text-center text-sm">読み込み中...</div>
      )}

      {!isLoading && !data && (
        <div className="flex flex-col items-center justify-center gap-3 py-20">
          <div className="bg-muted flex size-12 items-center justify-center rounded-full">
            <PiChartBarDuotone className="text-muted-foreground size-6" />
          </div>
          <p className="text-foreground text-base font-medium">データがありません</p>
          <p className="text-muted-foreground text-sm">ポモドーロを記録すると統計が表示されます</p>
        </div>
      )}

      {!isLoading && data && (
        <div className="flex flex-col gap-8">
          {/* ストリーク — ヒーローセクション */}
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

          {/* 統計カード */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              icon={<PiLightningBold className="text-primary size-4" />}
              label="合計"
              value={String(data.totalPomodoros)}
              unit="回"
            />
            <StatCard
              icon={<PiClockBold className="text-primary size-4" />}
              label="合計時間"
              value={formatMinutes(data.totalMinutes)}
            />
            <StatCard
              icon={<PiTrendUpBold className="text-primary size-4" />}
              label="今週"
              value={String(data.thisWeek)}
              unit="回"
            />
            <StatCard
              icon={<PiFireBold className="text-primary size-4" />}
              label="今月"
              value={String(data.thisMonth)}
              unit="回"
            />
          </div>

          {/* サブ統計 */}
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

          {/* アクティビティカレンダー */}
          <div className="bg-card rounded-2xl border p-5 sm:p-6">
            <h3 className="text-foreground mb-5 text-base font-semibold">アクティビティ</h3>
            <ActivityCalendar data={data.calendar} />
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  unit,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div className="bg-card rounded-xl border px-4 py-4">
      <div className="mb-2 flex items-center gap-1.5">
        {icon}
        <span className="text-muted-foreground text-[11px] font-medium">{label}</span>
      </div>
      <p className="text-foreground text-2xl leading-none font-bold tabular-nums">
        {value}
        {unit && <span className="text-muted-foreground ml-1 text-xs font-normal">{unit}</span>}
      </p>
    </div>
  );
}
