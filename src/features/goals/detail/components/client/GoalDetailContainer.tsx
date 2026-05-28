"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { GOAL_STATUS, TASK_STATUS } from "@features/goals/constants";
import {
  getActivePomodoroGoalId,
  getActivePomodoroTaskId,
} from "@features/pomodoro-timer/lib/pomodoro-storage";
import { showErrorToast } from "@lib/api-client";

import { useCreateTask } from "../../hooks/mutation/useCreateTask";
import { useDeleteGoal } from "../../hooks/mutation/useDeleteGoal";
import { useDeleteTask } from "../../hooks/mutation/useDeleteTask";
import { useUpdateGoal } from "../../hooks/mutation/useUpdateGoal";
import { useUpdateTask } from "../../hooks/mutation/useUpdateTask";
import { useGetGoal } from "../../hooks/query/useGetGoal";
import { useGetGoalStats } from "../../hooks/query/useGetGoalStats";
import { useGetTasks } from "../../hooks/query/useGetTasks";
import { GoalDetailPresenter } from "./GoalDetailPresenter";

import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { CreateTaskInput, UpdateTaskInput } from "@external/dto/task/task.dto";
import type { GoalStatus } from "../../types/goal";
import type { Task, TaskStatus } from "../../types/task";

type Props = {
  goalId: string;
};

export const GoalDetailContainer = ({ goalId }: Props) => {
  const router = useRouter();

  const {
    data: goal,
    setData: setGoal,
    isLoading: goalLoading,
    refetch: refetchGoal,
    silentRefetch: silentRefetchGoal,
  } = useGetGoal(goalId);
  const {
    data: tasks,
    setData: setTasks,
    isLoading: tasksLoading,
    refetch: refetchTasks,
    silentRefetch: silentRefetchTasks,
  } = useGetTasks(goalId);
  const { data: stats, refetch: refetchStats } = useGetGoalStats(goalId);

  const isLoading = goalLoading || tasksLoading;

  const { execute: execCreateTask } = useCreateTask();
  const { execute: execDeleteGoal } = useDeleteGoal();
  const { execute: execDeleteTask } = useDeleteTask();
  const { execute: execUpdateGoal } = useUpdateGoal();
  const { execute: execUpdateTask } = useUpdateTask();

  const [isGoalModalOpen, setIsGoalModalOpen] = useState<boolean>(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const reload = (): void => {
    refetchGoal();
    refetchTasks();
    refetchStats();
  };

  const handleDeleteGoal = async (): Promise<void> => {
    if (!goal || isLoading) return;
    if (getActivePomodoroGoalId() === goal.id) {
      toast.error("ポモドーロ実行中のゴールは削除できません");
      return;
    }
    if (!window.confirm(`「${goal.name}」を削除しますか？`)) return;
    try {
      await execDeleteGoal(goal.id);
      toast.success("ゴールを削除しました");
      router.push("/goals");
    } catch (e: unknown) {
      showErrorToast(e, "ゴールの削除に失敗しました");
    }
  };

  const handleUpdateGoal = async (data: UpdateGoalInput): Promise<void> => {
    if (!goal) return;
    try {
      await execUpdateGoal(goal.id, data);
      toast.success("ゴールを更新しました");
      setIsGoalModalOpen(false);
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "ゴールの更新に失敗しました");
    }
  };

  const handleChangeGoalStatus = async (status: GoalStatus): Promise<void> => {
    if (!goal) return;
    setGoal((prev) => (prev ? { ...prev, status } : prev));
    try {
      await execUpdateGoal(goal.id, { status });
      if (status === GOAL_STATUS.COMPLETED) toast.success("ゴールを完了しました");
      if (status === GOAL_STATUS.ARCHIVED) toast.success("ゴールをアーカイブしました");
      if (status === GOAL_STATUS.ACTIVE) toast.success("ゴールを進行中に戻しました");
      silentRefetchGoal();
    } catch (e: unknown) {
      showErrorToast(e, "ステータスの変更に失敗しました");
      silentRefetchGoal();
    }
  };

  const handleCreateTask = async (data: UpdateTaskInput): Promise<void> => {
    try {
      await execCreateTask(data as CreateTaskInput);
      toast.success("タスクを追加しました");
      setIsTaskModalOpen(false);
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "タスクの作成に失敗しました");
    }
  };

  const handleUpdateTask = async (data: UpdateTaskInput): Promise<void> => {
    if (!editingTask) return;
    try {
      await execUpdateTask(editingTask.id, data);
      toast.success("タスクを更新しました");
      setEditingTask(null);
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "タスクの更新に失敗しました");
    }
  };

  const handleDeleteTask = async (task: Task): Promise<void> => {
    if (getActivePomodoroTaskId() === task.id) {
      toast.error("ポモドーロ実行中のタスクは削除できません");
      return;
    }
    if (!window.confirm(`「${task.title}」を削除しますか？`)) return;
    try {
      await execDeleteTask(task.id);
      toast.success("タスクを削除しました");
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "タスクの削除に失敗しました");
    }
  };

  const handleChangeTaskStatus = async (task: Task, status: TaskStatus): Promise<void> => {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status } : t)));
    try {
      await execUpdateTask(task.id, { status });
      if (status === TASK_STATUS.DONE) toast.success("タスクを完了しました");
      silentRefetchTasks();
      refetchStats();
    } catch (e: unknown) {
      showErrorToast(e, "ステータスの変更に失敗しました");
      silentRefetchTasks();
    }
  };

  return (
    <GoalDetailPresenter
      goalId={goalId}
      goal={goal}
      tasks={tasks}
      stats={stats}
      isLoading={isLoading}
      isGoalModalOpen={isGoalModalOpen}
      isTaskModalOpen={isTaskModalOpen}
      editingTask={editingTask}
      selectedTask={selectedTask}
      onOpenGoalModal={() => setIsGoalModalOpen(true)}
      onCloseGoalModal={() => setIsGoalModalOpen(false)}
      onOpenTaskModal={() => setIsTaskModalOpen(true)}
      onCloseTaskModal={() => setIsTaskModalOpen(false)}
      onSetEditingTask={setEditingTask}
      onSetSelectedTask={setSelectedTask}
      onDeleteGoal={handleDeleteGoal}
      onUpdateGoal={handleUpdateGoal}
      onChangeGoalStatus={handleChangeGoalStatus}
      onCreateTask={handleCreateTask}
      onUpdateTask={handleUpdateTask}
      onDeleteTask={handleDeleteTask}
      onChangeTaskStatus={handleChangeTaskStatus}
    />
  );
};
