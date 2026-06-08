import { useQuery } from "@tanstack/react-query";

import { taskKeys } from "../../shared/queryKeys";

import { fetchTasks } from "../api/tasks";

export const useGetTasks = () => useQuery({ queryKey: taskKeys.list(), queryFn: fetchTasks });
