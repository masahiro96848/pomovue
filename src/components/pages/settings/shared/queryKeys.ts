// 設定関連 queryKey を一元管理する Factory。文字列直書きは禁止。
export const settingsKeys = {
  all: ["settings"] as const,
  profile: () => [...settingsKeys.all, "profile"] as const,
} as const;
