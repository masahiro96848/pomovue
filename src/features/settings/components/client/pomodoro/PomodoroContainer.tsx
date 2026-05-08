"use client";

import { useState } from "react";
import { toast } from "sonner";

import {
  DEFAULT_SETTINGS,
  loadPomodoroSettings,
  savePomodoroSettings,
} from "@features/pomodoro-timer/constants/pomodoro-settings";

import { PomodoroPresenter } from "./PomodoroPresenter";

import type { PomodoroSettings } from "@features/pomodoro-timer/constants/pomodoro-settings";

export const PomodoroContainer = () => {
  const [settings, setSettings] = useState<PomodoroSettings>(loadPomodoroSettings);

  const handleChange = (key: keyof PomodoroSettings, value: string) => {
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
    <PomodoroPresenter
      settings={settings}
      onChangeField={handleChange}
      onSave={handleSave}
      onReset={handleReset}
    />
  );
};
