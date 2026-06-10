import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { taskKeys } from "@/components/pages/tasks/shared/queryKeys";

import { fetchCalendarTasks } from "../api/tasks";

// 対象週（月〜日）の予定タスク。週ナビゲーションで範囲が変わると再取得する。
export const useGetWeekTasks = (range: { from: string; to: string }) =>
  useQuery({
    queryKey: taskKeys.calendar(range),
    queryFn: () => fetchCalendarTasks(range.from, range.to),
    placeholderData: keepPreviousData,
  });
