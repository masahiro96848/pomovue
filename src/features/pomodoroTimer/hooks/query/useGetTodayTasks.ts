"use client";

import { useCallback } from "react";

import { fetchDashboardTasks } from "@features/dashboard/hooks/query/useGetDashboardTasks";
import { toDateString } from "@shared/lib/date";

import { useQuery } from "@shared/hooks/useQuery";

import type { DashboardTask } from "@features/dashboard/types/dashboard";

export type TodayTask = {
  id: string;
  title: string;
  goalId: string | null;
  goalColor: string | null;
  goalName: string | null;
};

function getWeekRange(today: Date): { weekStart: string; weekEnd: string } {
  const day = today.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { weekStart: toDateString(monday), weekEnd: toDateString(sunday) };
}

function isToday(dateStr: string | null, todayStr: string): boolean {
  if (!dateStr) return false;
  return dateStr.slice(0, 10) === todayStr;
}

function toTodayTask(t: DashboardTask): TodayTask {
  return {
    id: t.id,
    title: t.title,
    goalId: t.goal?.id ?? t.goalId,
    goalColor: t.goal?.color ?? null,
    goalName: t.goal?.name ?? null,
  };
}

export async function fetchTodayTasks(): Promise<TodayTask[]> {
  const now = new Date();
  const todayStr = toDateString(now);
  const { weekStart, weekEnd } = getWeekRange(now);

  const all = await fetchDashboardTasks(weekStart, weekEnd, todayStr);

  return all
    .filter(
      (t) =>
        t.status !== "done" &&
        (isToday(t.addedToTodayAt, todayStr) || isToday(t.scheduledDate, todayStr)),
    )
    .map(toTodayTask);
}

export function useGetTodayTasks() {
  const fetcher = useCallback(async (): Promise<TodayTask[]> => {
    return fetchTodayTasks();
  }, []);

  return useQuery<TodayTask[]>({ fetcher, initialData: [] });
}
