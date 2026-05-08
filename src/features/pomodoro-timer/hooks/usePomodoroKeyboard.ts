"use client";

import { useEffect } from "react";

import { POMODORO_STATUS } from "../context/PomodoroContext";
import { usePomodoro } from "./usePomodoro";

// ────────────────────────────────────────
// usePomodoroKeyboard
//
// ポモドーロタイマーのキーボードショートカットを提供する。
//
// - Space: WORKING 中の一時停止 / 再開トグル
// - Escape: WORKING / BREAK 中の中断（やめる）
// - INPUT, TEXTAREA, SELECT, contentEditable にフォーカス中は無効
// ────────────────────────────────────────

const IGNORED_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

export const usePomodoroKeyboard = () => {
  const { state, isPaused, pausePomodoro, resumePomodoro, stopPomodoro } = usePomodoro();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (IGNORED_TAGS.has(target.tagName) || target.isContentEditable) return;

      if (e.key === " " && state.status === POMODORO_STATUS.WORKING) {
        e.preventDefault();
        if (isPaused) {
          resumePomodoro();
        } else {
          pausePomodoro();
        }
      }

      if (e.key === "Escape" && state.status !== POMODORO_STATUS.IDLE) {
        e.preventDefault();
        stopPomodoro();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [state.status, isPaused, pausePomodoro, resumePomodoro, stopPomodoro]);
};
