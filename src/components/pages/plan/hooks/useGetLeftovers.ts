import { useQuery } from "@tanstack/react-query";

import { taskKeys } from "@/components/pages/tasks/shared/queryKeys";

import { fetchTasks } from "../api/tasks";

// 先週のやり残し = 予定日が今日より前で未完（status=todo）のタスク。
export const useGetLeftovers = (todayStr: string) =>
  useQuery({
    queryKey: taskKeys.list({ status: "todo", overdueBefore: todayStr }),
    queryFn: () => fetchTasks({ status: "todo", overdueBefore: todayStr }),
  });
