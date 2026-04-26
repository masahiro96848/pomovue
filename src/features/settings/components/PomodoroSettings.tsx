"use client";

import { useState } from "react";
import { PiTimerDuotone } from "react-icons/pi";
import { toast } from "sonner";

import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";

import {
  DEFAULT_SETTINGS,
  loadPomodoroSettings,
  savePomodoroSettings,
} from "@features/timer/constants/pomodoro-settings";

import type { PomodoroSettings as Settings } from "@features/timer/constants/pomodoro-settings";

const FIELDS: { key: keyof Settings; label: string; min: number; max: number; unit: string }[] = [
  { key: "workMinutes", label: "作業時間", min: 1, max: 120, unit: "分" },
  { key: "shortBreakMinutes", label: "短い休憩", min: 1, max: 30, unit: "分" },
  { key: "longBreakMinutes", label: "長い休憩", min: 1, max: 60, unit: "分" },
  {
    key: "sessionsBeforeLongBreak",
    label: "長い休憩までのセッション数",
    min: 1,
    max: 10,
    unit: "回",
  },
  {
    key: "weeklyGoalPomodoros",
    label: "週間目標ポモドーロ数",
    min: 1,
    max: 100,
    unit: "回",
  },
];

export function PomodoroSettings() {
  const [settings, setSettings] = useState<Settings>(loadPomodoroSettings);

  const handleChange = (key: keyof Settings, value: string) => {
    const num = Number.parseInt(value, 10);
    if (Number.isNaN(num)) return;
    setSettings((prev) => ({ ...prev, [key]: num }));
  };

  const handleSave = () => {
    savePomodoroSettings(settings);
    toast.success("ポモドーロ設定を保存しました");
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    savePomodoroSettings(DEFAULT_SETTINGS);
    toast.success("デフォルト設定に戻しました");
  };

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
          {FIELDS.map(({ key, label, min, max, unit }) => (
            <div key={key} className="flex items-center justify-between gap-4">
              <Label className="text-sm">{label}</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={min}
                  max={max}
                  value={settings[key]}
                  onChange={(e) => handleChange(key, e.target.value)}
                  className="w-20 text-center"
                />
                <span className="text-muted-foreground text-sm">{unit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handleReset}
          className="text-muted-foreground hover:text-foreground text-sm transition-colors"
        >
          デフォルトに戻す
        </button>
        <Button onClick={handleSave}>設定を保存</Button>
      </div>
    </div>
  );
}
