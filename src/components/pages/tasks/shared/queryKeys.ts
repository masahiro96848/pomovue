import type { components } from "@external/api-client/generated/types";

type TaskStatus = components["schemas"]["TaskStatus"];

// タスク関連 queryKey を一元管理する Factory。文字列直書きは禁止。
export const taskKeys = {
  all: ["tasks"] as const,
  lists: () => [...taskKeys.all, "list"] as const,
  list: (filters: { goalId?: string; status?: TaskStatus } = {}) =>
    [...taskKeys.lists(), filters] as const,
  details: () => [...taskKeys.all, "detail"] as const,
  detail: (id: string) => [...taskKeys.details(), id] as const,
} as const;
