"use client";

import { PiTimerDuotone } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";

import {
  SHORT_BREAK_MINUTES,
  WORK_MINUTES,
} from "@features/pomodoroTimer/constants/pomodoro-settings";

import type { PomodoroSettings } from "@features/pomodoroTimer/constants/pomodoro-settings";

type Props = {
  settings: PomodoroSettings;
  onChangeField: (key: keyof PomodoroSettings, value: string) => void;
  onSave: () => void;
  onReset: () => void;
};

export function PomodoroPresenter({ settings, onChangeField, onSave, onReset }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <div className="border-border bg-card rounded-xl border">
        <div className="border-border border-b px-4 py-4 sm:px-6">
          <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <PiTimerDuotone className="text-muted-foreground size-4" />
            ポモドーロ設定
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">作業時間・休憩時間をカスタマイズ</p>
        </div>
        <div className="flex flex-col gap-4 px-4 py-4 sm:px-6">
          {/* 固定値の表示 */}
          <div className="flex items-center justify-between gap-4">
            <Label className="text-sm">作業時間</Label>
            <span className="text-muted-foreground text-sm">{WORK_MINUTES}分（固定）</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <Label className="text-sm">休憩時間</Label>
            <span className="text-muted-foreground text-sm">{SHORT_BREAK_MINUTES}分（固定）</span>
          </div>

          {/* 編集可能な設定 */}
          <div className="flex items-center justify-between gap-4">
            <Label className="text-sm">週間目標ポモドーロ数</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                max={100}
                value={settings.weeklyGoalPomodoros}
                onChange={(e) => onChangeField("weeklyGoalPomodoros", e.target.value)}
                className="w-20 text-center"
              />
              <span className="text-muted-foreground text-sm">回</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onReset}
          className="text-muted-foreground hover:text-foreground text-sm transition-colors"
        >
          デフォルトに戻す
        </button>
        <Button onClick={onSave}>設定を保存</Button>
      </div>
    </div>
  );
}
