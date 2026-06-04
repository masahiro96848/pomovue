import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { getActivePomodoroGoalId, getActivePomodoroTaskId } from "@shared/pomodoro";

import { toGoalUpdateInput } from "@/components/pages/goals/shared/schema";

import { useCreateGoalTask } from "./components/create-task/hooks/useCreateGoalTask";
import { useDeleteGoal } from "./components/delete/hooks/useDeleteGoal";
import { useGetGoal } from "./components/detail/hooks/useGetGoal";
import { useGetGoalTasks } from "./components/detail/hooks/useGetGoalTasks";
import { useDeleteGoalTask } from "./components/task-detail/hooks/useDeleteGoalTask";
import { useUpdateGoalTask } from "./components/task-detail/hooks/useUpdateGoalTask";
import { useUpdateGoal } from "./components/update/hooks/useUpdateGoal";
import { GoalDetailTemplate } from "./template";

import type { GoalFormValues } from "@/components/pages/goals/shared/schema";
import type { components } from "@external/api-client/generated/types";
import type { GoalTaskFormResult } from "./components/create-task/ui/TaskFormModal";

type Task = components["schemas"]["Task"];
type TaskCreate = components["schemas"]["TaskCreate"];
type TaskUpdate = components["schemas"]["TaskUpdate"];
type TaskStatus = components["schemas"]["TaskStatus"];

type Props = {
  id: string;
};

export const GoalDetailPage = ({ id }: Props) => {
  const navigate = useNavigate();
  const { data: goal, isPending, isError } = useGetGoal(id);
  const { data: tasksData, isPending: isTasksPending, isError: isTasksError } = useGetGoalTasks(id);
  const updateGoal = useUpdateGoal(id);
  const deleteGoal = useDeleteGoal(id);
  const createTask = useCreateGoalTask(id);
  const updateTask = useUpdateGoalTask(id);
  const deleteTask = useDeleteGoalTask(id);

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isTaskDrawerOpen, setIsTaskDrawerOpen] = useState<boolean>(false);

  const tasks = useMemo<Task[]>(() => tasksData ?? [], [tasksData]);
  const selectedTask = useMemo<Task | null>(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  );

  const handleEdit = (): void => setIsModalOpen(true);
  const handleModalClose = (): void => setIsModalOpen(false);
  const handleAddTask = (): void => setIsTaskModalOpen(true);
  const handleTaskModalClose = (): void => setIsTaskModalOpen(false);

  const handleSelectTask = (task: Task): void => {
    setSelectedTaskId(task.id);
    setIsTaskDrawerOpen(true);
  };

  const handleTaskDrawerClose = (): void => {
    setIsTaskDrawerOpen(false);
    setSelectedTaskId(null);
  };

  const handleUpdateTaskField = async (taskId: string, partial: TaskUpdate): Promise<void> => {
    try {
      await updateTask.mutateAsync({ id: taskId, input: partial });
    } catch {
      toast.error("タスクの更新に失敗しました");
    }
  };

  const handleToggleTaskStatus = async (taskId: string, nextStatus: TaskStatus): Promise<void> => {
    try {
      await updateTask.mutateAsync({ id: taskId, input: { status: nextStatus } });
    } catch {
      toast.error("タスクの更新に失敗しました");
    }
  };

  const handleDeleteTask = async (taskId: string): Promise<void> => {
    if (getActivePomodoroTaskId() === taskId) {
      toast.error("ポモドーロ実行中のタスクは削除できません");
      return;
    }
    if (!window.confirm("このタスクを削除しますか？")) return;
    try {
      await deleteTask.mutateAsync(taskId);
      toast.success("タスクを削除しました");
      handleTaskDrawerClose();
    } catch {
      toast.error("タスクの削除に失敗しました");
    }
  };

  const handleSubmit = async (values: GoalFormValues): Promise<void> => {
    try {
      await updateGoal.mutateAsync(toGoalUpdateInput(values));
      toast.success("ゴールを更新しました");
      handleModalClose();
    } catch {
      toast.error("ゴールの更新に失敗しました");
    }
  };

  const handleCreateTask = async (result: GoalTaskFormResult): Promise<void> => {
    const input: TaskCreate = {
      title: result.title,
      goalId: id,
      ...(result.description ? { description: result.description } : {}),
      ...(result.priority ? { priority: result.priority } : {}),
      ...(result.scheduledDate ? { scheduledDate: result.scheduledDate } : {}),
    };
    try {
      await createTask.mutateAsync(input);
      toast.success("タスクを追加しました");
      handleTaskModalClose();
    } catch {
      toast.error("タスクの追加に失敗しました");
    }
  };

  const handleDelete = async (): Promise<void> => {
    if (!goal) return;
    if (getActivePomodoroGoalId() === goal.id) {
      toast.error("ポモドーロ実行中のゴールは削除できません");
      return;
    }
    if (!window.confirm(`「${goal.name}」を削除しますか？`)) return;
    try {
      await deleteGoal.mutateAsync();
      toast.success("ゴールを削除しました");
      navigate("/goals");
    } catch {
      toast.error("ゴールの削除に失敗しました");
    }
  };

  return (
    <GoalDetailTemplate
      goal={goal}
      isPending={isPending}
      isError={isError}
      tasks={tasks}
      isTasksPending={isTasksPending}
      isTasksError={isTasksError}
      isModalOpen={isModalOpen}
      isTaskModalOpen={isTaskModalOpen}
      isTaskSubmitting={createTask.isPending}
      selectedTask={selectedTask}
      isTaskDrawerOpen={isTaskDrawerOpen}
      isTaskDeleting={deleteTask.isPending}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onAddTask={handleAddTask}
      onSubmit={handleSubmit}
      onModalClose={handleModalClose}
      onTaskSubmit={handleCreateTask}
      onTaskModalClose={handleTaskModalClose}
      onSelectTask={handleSelectTask}
      onTaskDrawerClose={handleTaskDrawerClose}
      onUpdateTaskField={handleUpdateTaskField}
      onToggleTaskStatus={handleToggleTaskStatus}
      onDeleteTask={handleDeleteTask}
    />
  );
};
