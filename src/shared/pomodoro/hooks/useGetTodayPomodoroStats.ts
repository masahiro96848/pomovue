import { useQuery } from "@tanstack/react-query";

import { fetchTodayPomodoroStats, type TodayPomodoroStats } from "../api/todayStats";
import { pomodoroKeys } from "../queryKeys";

import type { UseQueryResult } from "@tanstack/react-query";

export const useGetTodayPomodoroStats = (): UseQueryResult<TodayPomodoroStats> =>
  useQuery({ queryKey: pomodoroKeys.todayStats(), queryFn: fetchTodayPomodoroStats });
