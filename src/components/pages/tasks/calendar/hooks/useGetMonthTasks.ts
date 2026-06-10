import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { taskKeys } from "../../shared/queryKeys";

import { fetchCalendarTasks } from "../api/tasks";

// 月グリッドの可視範囲（前後月を含む 42 日）の予定タスク。月送りで範囲が変わると再取得する。
export const useGetMonthTasks = (range: { from: string; to: string }) =>
  useQuery({
    queryKey: taskKeys.calendar(range),
    queryFn: () => fetchCalendarTasks(range.from, range.to),
    placeholderData: keepPreviousData,
  });
