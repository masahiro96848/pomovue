"use client";

import { useEffect, useMemo, useState } from "react";
import { PiCaretDownBold, PiCaretUpBold } from "react-icons/pi";

import { useGetStreak } from "@features/insights/hooks/query/useGetStreak";
import { usePomodoro } from "@features/pomodoro-timer/hooks/usePomodoro";

import { cn } from "@shared/lib/utils";

import { computeBannerStage, pickBannerMessage } from "../../../lib/banner-messages";

const COLLAPSED_KEY = "pomovue:today-banner-collapsed";

export const TodayBanner = () => {
  const { data, refetch } = useGetStreak();
  const { onSessionComplete } = usePomodoro();

  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1");
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    return onSessionComplete(() => {
      refetch();
    });
  }, [onSessionComplete, refetch]);

  const toggle = (): void => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // localStorage 不可（プライベートモード等）は無視
      }
      return next;
    });
  };

  const weeklyProgress = data?.weeklyProgress;
  const stage = weeklyProgress
    ? computeBannerStage(weeklyProgress.completed, weeklyProgress.goal)
    : null;

  // ステージが変わったときだけランダムに選び直す
  const message = useMemo(() => (stage ? pickBannerMessage(stage) : ""), [stage]);

  if (!weeklyProgress) return null;

  const { completed, goal } = weeklyProgress;
  const ratio = goal > 0 ? Math.min(completed / goal, 1) : 0;
  const widthPercent = Math.round(ratio * 100);
  const isAchieved = completed >= goal;

  return (
    <div
      className={cn(
        "border-border bg-card flex flex-col gap-1 border-b px-3 py-2 sm:px-6",
        !hydrated && "invisible",
      )}
    >
      <div className="flex items-center gap-3">
        <div className="text-foreground flex flex-shrink-0 items-center gap-1.5 text-xs font-semibold">
          <span>🎯</span>
          <span>今週</span>
        </div>

        {!collapsed && (
          <>
            <div className="bg-muted relative h-2 flex-1 overflow-hidden rounded-full">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  isAchieved ? "bg-emerald-500" : "bg-primary",
                )}
                style={{ width: `${widthPercent}%` }}
              />
            </div>
            <span className="text-foreground flex-shrink-0 text-xs font-bold tabular-nums">
              {completed} / {goal}
            </span>
            {message && (
              <span className="text-muted-foreground hidden flex-shrink-0 text-xs sm:inline">
                {message}
              </span>
            )}
          </>
        )}

        {collapsed && (
          <span className="text-muted-foreground text-xs tabular-nums">
            {completed} / {goal}
            {message && <span className="hidden sm:inline"> ・ {message}</span>}
          </span>
        )}

        <button
          type="button"
          onClick={toggle}
          className="hover:bg-muted ml-auto flex size-6 flex-shrink-0 items-center justify-center rounded transition-colors"
          aria-label={collapsed ? "展開" : "折りたたみ"}
        >
          {collapsed ? (
            <PiCaretDownBold className="size-3" />
          ) : (
            <PiCaretUpBold className="size-3" />
          )}
        </button>
      </div>
    </div>
  );
};
