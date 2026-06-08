import { toDateString } from "@shared/lib/date";

import type { components } from "@external/api-client/generated/types";

type GoalStatus = components["schemas"]["GoalStatus"];
type EndDateUrgency = "overdue" | "soon" | "normal";

export const DEFAULT_GOAL_COLOR = "#6b7280";

const URGENCY_SOON_DAYS = 7;

// 終了日の緊急度。期日超過 = overdue、7日以内 = soon、それ以外 = normal。
export const getEndDateUrgency = (endDate: string): EndDateUrgency => {
  const dateStr = endDate.slice(0, 10);
  const today = toDateString(new Date());
  if (dateStr < today) return "overdue";

  const soon = new Date();
  soon.setDate(soon.getDate() + URGENCY_SOON_DAYS);
  if (dateStr <= toDateString(soon)) return "soon";

  return "normal";
};

export const STATUS_CONFIG: Record<GoalStatus, { label: string; chip: string }> = {
  active: { label: "進行中", chip: "bg-primary/10 text-primary" },
  completed: { label: "完了", chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  archived: { label: "アーカイブ", chip: "bg-muted text-muted-foreground" },
};
