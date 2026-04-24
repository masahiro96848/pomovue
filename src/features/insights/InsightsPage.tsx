"use client";

import { useEffect, useRef, useState } from "react";
import { PiChartBarDuotone } from "react-icons/pi";
import { toast } from "sonner";

import { EnergyMap } from "./components/EnergyMap";
import { FocusAnalysisChart } from "./components/FocusAnalysisChart";
import { GoalDistributionChart } from "./components/GoalDistributionChart";
import { InsightCards } from "./components/InsightCards";
import { PeriodFilter } from "./components/PeriodFilter";
import { TrendsChart } from "./components/TrendsChart";
import { fetchInsights } from "./fetchers/fetchInsights";

import type { InsightPeriod, InsightsData } from "./types";

type InsightsState = {
  data: InsightsData | null;
  isLoading: boolean;
};

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
}

export function InsightsPage() {
  const [period, setPeriod] = useState<InsightPeriod>("1m");
  const [state, setState] = useState<InsightsState>({ data: null, isLoading: true });
  const versionRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const version = ++versionRef.current;
    fetchInsights(period)
      .then((data) => {
        if (!cancelled && versionRef.current === version) {
          setState({ data, isLoading: false });
        }
      })
      .catch(() => {
        if (!cancelled && versionRef.current === version) {
          setState({ data: null, isLoading: false });
          toast.error("インサイトの取得に失敗しました");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const handlePeriodChange = (p: InsightPeriod) => {
    setState((prev) => ({ ...prev, isLoading: true }));
    setPeriod(p);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      {/* ヘッダー */}
      <div className="mb-6 sm:mb-8">
        <p className="text-muted-foreground mb-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
          Insights
        </p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-foreground text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
              インサイト
            </h1>
            <p className="text-muted-foreground mt-1.5 max-w-prose text-sm leading-relaxed">
              ポモドーロデータから集中パターンを分析します。
            </p>
          </div>
          <PeriodFilter value={period} onChange={handlePeriodChange} />
        </div>
      </div>

      {/* ローディング */}
      {state.isLoading && (
        <div className="text-muted-foreground py-12 text-center text-sm">読み込み中...</div>
      )}

      {/* データなし */}
      {!state.isLoading && !state.data && (
        <div className="flex flex-col items-center justify-center gap-3 py-20">
          <div className="bg-muted flex size-12 items-center justify-center rounded-full">
            <PiChartBarDuotone className="text-muted-foreground size-6" />
          </div>
          <p className="text-foreground text-base font-medium">データがありません</p>
          <p className="text-muted-foreground text-sm">
            ポモドーロを記録するとインサイトが表示されます
          </p>
        </div>
      )}

      {/* メインコンテンツ */}
      {!state.isLoading && state.data && (
        <div className="flex flex-col gap-6">
          {/* サマリー */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border px-4 py-3">
              <p className="text-muted-foreground text-xs">ポモドーロ数</p>
              <p className="text-foreground text-2xl font-bold tabular-nums">
                {state.data.totalPomodoros}
              </p>
            </div>
            <div className="rounded-xl border px-4 py-3">
              <p className="text-muted-foreground text-xs">合計作業時間</p>
              <p className="text-foreground text-2xl font-bold tabular-nums">
                {formatMinutes(state.data.totalMinutes)}
              </p>
            </div>
          </div>

          {/* インサイトカード */}
          <InsightCards cards={state.data.cards} />

          {/* 週次トレンド */}
          <section className="rounded-xl border p-4">
            <h3 className="text-foreground mb-3 text-sm font-semibold">週次トレンド</h3>
            <TrendsChart data={state.data.trends} />
          </section>

          {/* ゴール別分布 */}
          <section className="rounded-xl border p-4">
            <h3 className="text-foreground mb-3 text-sm font-semibold">ゴール別の時間配分</h3>
            <GoalDistributionChart data={state.data.goalDistribution} />
          </section>

          {/* エネルギーマップ */}
          <section className="rounded-xl border p-4">
            <h3 className="text-foreground mb-3 text-sm font-semibold">エネルギーマップ</h3>
            <p className="text-muted-foreground mb-3 text-xs">曜日 x 時間帯ごとのポモドーロ回数</p>
            <EnergyMap data={state.data.energyMap} />
          </section>

          {/* 集中度分析 */}
          <section className="rounded-xl border p-4">
            <h3 className="text-foreground mb-3 text-sm font-semibold">集中度分析</h3>
            <FocusAnalysisChart
              byHour={state.data.focusAnalysis.byHour}
              byDayOfWeek={state.data.focusAnalysis.byDayOfWeek}
            />
          </section>
        </div>
      )}
    </div>
  );
}
