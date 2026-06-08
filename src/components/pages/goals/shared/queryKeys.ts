import type { components } from "@external/api-client/generated/types";

type GoalStatus = components["schemas"]["GoalStatus"];

// ゴール関連 queryKey を一元管理する Factory。文字列直書きは禁止。
export const goalKeys = {
  all: ["goals"] as const,
  lists: () => [...goalKeys.all, "list"] as const,
  list: (filters: { status?: GoalStatus }) => [...goalKeys.lists(), filters] as const,
  details: () => [...goalKeys.all, "detail"] as const,
  detail: (id: string) => [...goalKeys.details(), id] as const,
  tasks: (goalId: string) => [...goalKeys.detail(goalId), "tasks"] as const,
} as const;
