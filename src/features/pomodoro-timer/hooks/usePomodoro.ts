"use client";

import { useContext } from "react";

import { PomodoroContext } from "../context/PomodoroContext";

// ────────────────────────────────────────
// usePomodoro
//
// PomodoroContext を消費するためのフック。
// Provider 外で呼ばれた場合はエラーを throw する。
// ────────────────────────────────────────

export const usePomodoro = () => {
  const context = useContext(PomodoroContext);
  if (!context) throw new Error("usePomodoro must be used within PomodoroProvider");
  return context;
};
