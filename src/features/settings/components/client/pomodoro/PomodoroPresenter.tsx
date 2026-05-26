"use client";

import { PiTimerDuotone } from "react-icons/pi";

import { Label } from "@shared/components/ui/Label";

import {
  SHORT_BREAK_MINUTES,
  WORK_MINUTES,
} from "@features/pomodoro-timer/constants/pomodoro-settings";

export const PomodoroPresenter = () => {
  return (
    <div className="flex flex-col gap-6">
      <div className="border-border bg-card rounded-xl border">
        <div className="border-border border-b px-4 py-4 sm:px-6">
          <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <PiTimerDuotone className="text-muted-foreground size-4" />
            ポモドーロ設定
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">作業時間・休憩時間</p>
        </div>
        <div className="flex flex-col gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <Label className="text-sm">作業時間</Label>
            <span className="text-muted-foreground text-sm">{WORK_MINUTES}分</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <Label className="text-sm">休憩時間</Label>
            <span className="text-muted-foreground text-sm">{SHORT_BREAK_MINUTES}分</span>
          </div>
        </div>
      </div>
    </div>
  );
};
