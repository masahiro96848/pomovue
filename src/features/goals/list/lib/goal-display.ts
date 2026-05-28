import type { GoalStatus } from "../types/goal";

type EndDateUrgency = "overdue" | "soon" | "normal";

export const DEFAULT_GOAL_COLOR = "#6B7280";

const URGENCY_SOON_DAYS = 7;

const toDateStr = (d: Date): string => d.toISOString().slice(0, 10);

const getTodayDateStr = (): string => toDateStr(new Date());

const getDateStrAfterDays = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateStr(d);
};

export const getEndDateUrgency = (endDate: string): EndDateUrgency => {
  const dateStr = endDate.slice(0, 10);
  if (dateStr < getTodayDateStr()) return "overdue";
  if (dateStr <= getDateStrAfterDays(URGENCY_SOON_DAYS)) return "soon";
  return "normal";
};

export const formatWorkMinutes = (minutes: number): string => {
  if (minutes <= 0) return "0分";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}分`;
  if (mins === 0) return `${hours}時間`;
  return `${hours}時間${mins}分`;
};

export const STATUS_CONFIG: Record<GoalStatus, { label: string; chip: string }> = {
  active: { label: "進行中", chip: "bg-primary/10 text-primary" },
  completed: { label: "完了", chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  archived: { label: "アーカイブ", chip: "bg-muted text-muted-foreground" },
};
