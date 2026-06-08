// 週次レビュー関連 queryKey を一元管理する Factory。文字列直書きは禁止。
export const reviewKeys = {
  all: ["weekly-reviews"] as const,
  weeks: () => [...reviewKeys.all, "week"] as const,
  // start = null は「直前の完結週」。週切替で key が変わり再取得される。
  week: (start: string | null) => [...reviewKeys.weeks(), start] as const,
} as const;
