// インサイト関連 queryKey を一元管理する Factory。文字列直書きは禁止。
export const insightKeys = {
  all: ["insights"] as const,
  summary: () => [...insightKeys.all, "summary"] as const,
  weeklyGoal: () => [...insightKeys.all, "weekly-goal"] as const,
  streak: () => [...insightKeys.all, "streak"] as const,
  weeklyReport: (range: { from: string; to: string }) =>
    [...insightKeys.all, "weekly-report", range] as const,
} as const;
