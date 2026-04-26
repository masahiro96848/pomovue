"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchDashboardTasks } from "@features/dashboard/hooks/query/useGetDashboardTasks";

import type { DashboardTask } from "@features/dashboard/types/dashboard";

export type TodayTask = {
  id: string;
  title: string;
  goalId: string | null;
  goalColor: string | null;
  goalName: string | null;
};

function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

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
  const [data, setData] = useState<TodayTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [version, setVersion] = useState(0);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const tasks = await fetchTodayTasks();
        if (!cancelled) setData(tasks);
      } catch {
        if (!cancelled) setData([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [version]);

  return { data, isLoading, refetch };
}
