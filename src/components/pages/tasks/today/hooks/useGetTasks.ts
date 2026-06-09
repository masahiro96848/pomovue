import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { taskKeys } from "../../shared/queryKeys";

import { fetchCalendarTasks } from "../api/tasks";

// 表示範囲（from..to）ごとに取得。範囲が変わる（ナビゲーション）と再取得するが、
// keepPreviousData で前範囲のデータを保持し、再取得中も画面のちらつきを防ぐ。
export const useGetTasks = (range: { from: string; to: string }) =>
  useQuery({
    queryKey: taskKeys.calendar(range),
    queryFn: () => fetchCalendarTasks(range.from, range.to),
    placeholderData: keepPreviousData,
  });
