import { useMutation, useQueryClient } from "@tanstack/react-query";

import { taskKeys } from "../../shared/queryKeys";

import { updateTask } from "../api/tasks";

import type { components } from "@external/api-client/generated/types";
import type { QueryKey } from "@tanstack/react-query";

type Task = components["schemas"]["Task"];
type TaskUpdate = components["schemas"]["TaskUpdate"];

type Variables = { id: string; input: TaskUpdate };
type Context = { previous: [QueryKey, Task[] | undefined][] };

// undefined のキー（据え置き）は適用せず、値 / null（クリア）のみ反映する。
const applyUpdate = (task: Task, input: TaskUpdate): Task => {
  const next: Task = { ...task };
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) (next as Record<string, unknown>)[key] = value;
  }
  return next;
};

/**
 * タスク更新（D&D 移動・リサイズ・status トグル・編集）。
 * 即時反映のため楽観的更新を行い、失敗時は onError でキャッシュを巻き戻す。
 */
export const useUpdateTask = () => {
  const queryClient = useQueryClient();
  return useMutation<Task, Error, Variables, Context>({
    mutationFn: ({ id, input }) => updateTask(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.lists() });
      const previous = queryClient.getQueriesData<Task[]>({ queryKey: taskKeys.lists() });
      queryClient.setQueriesData<Task[]>({ queryKey: taskKeys.lists() }, (old) =>
        old?.map((task) => (task.id === id ? applyUpdate(task, input) : task)),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeys.lists() }),
  });
};
