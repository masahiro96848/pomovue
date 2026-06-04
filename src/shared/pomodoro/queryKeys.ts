// ポモドーロ関連 queryKey を一元管理する Factory。文字列直書きは禁止。
export const pomodoroKeys = {
  all: ["pomodoro"] as const,
  todayStats: () => [...pomodoroKeys.all, "today-stats"] as const,
} as const;
