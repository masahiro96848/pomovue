import { useQuery } from "@tanstack/react-query";

import { taskKeys } from "@/components/pages/tasks/shared/queryKeys";

import { fetchTasks } from "../api/tasks";

// ゴール別バックログ = 予定日が未設定で未完（status=todo）のタスク。
// queryKey は tasks 画面の taskKeys を共有しキャッシュを一本化する（queryKey 定数は画面間 import の例外）。
export const useGetBacklog = () =>
  useQuery({
    queryKey: taskKeys.list({ status: "todo", scheduled: "none" }),
    queryFn: () => fetchTasks({ status: "todo", scheduled: "none" }),
  });
