import type { components } from "@external/api-client/generated/types";

type TaskStatus = components["schemas"]["TaskStatus"];

// タスク関連 queryKey を一元管理する Factory。文字列直書きは禁止。
export const taskKeys = {
  all: ["tasks"] as const,
  lists: () => [...taskKeys.all, "list"] as const,
  list: (
    filters: {
      goalId?: string;
      status?: TaskStatus;
      overdueBefore?: string;
      scheduled?: "none";
    } = {},
  ) => [...taskKeys.lists(), filters] as const,
  // Today カレンダー用（表示範囲ごとにキャッシュ）。lists() 配下に置くことで
  // 既存 mutation の invalidate / 楽観的更新（taskKeys.lists() 前方一致）がそのまま効く。
  calendar: (range: { from: string; to: string }) =>
    [...taskKeys.lists(), "calendar", range] as const,
  details: () => [...taskKeys.all, "detail"] as const,
  detail: (id: string) => [...taskKeys.details(), id] as const,
} as const;
