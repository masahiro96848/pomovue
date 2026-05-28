"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { GOAL_STATUS } from "@features/goals/constants";
import { fetchGoals } from "@features/goals/list/hooks/query/useGetGoals";
import { getActivePomodoroGoalId } from "@features/pomodoro-timer/lib/pomodoro-storage";
import { showErrorToast } from "@lib/api-client";

import { useCreateTask } from "../../hooks/mutation/useCreateTask";
import { useDeleteGoal } from "../../hooks/mutation/useDeleteGoal";
import { useDetailTaskMutations } from "../../hooks/mutation/useDetailTaskMutations";
import { useUpdateGoal } from "../../hooks/mutation/useUpdateGoal";
import { useGetGoal } from "../../hooks/query/useGetGoal";
import { useGetGoalStats } from "../../hooks/query/useGetGoalStats";
import { useGetTasks } from "../../hooks/query/useGetTasks";
import { GoalDetailPresenter } from "./GoalDetailPresenter";

import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { CreateTaskInput, UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal as ListGoal } from "@features/goals/list/types/goal";
import type { KanbanTask } from "@features/tasks/types/kanban";
import type { GoalStatus } from "../../types/goal";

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
  } = useGetTasks(goalId);
  const { data: stats, refetch: refetchStats } = useGetGoalStats(goalId);

  const [goalsForForm, setGoalsForForm] = useState<ListGoal[]>([]);
  useEffect(() => {
    void (async () => {
      try {
        setGoalsForForm(await fetchGoals("active"));
      } catch {
        // ゴール選択肢の取得失敗は致命ではないので無視
      }
    })();
  }, []);

  const isLoading = goalLoading || tasksLoading;

  const { execute: execCreateTask } = useCreateTask();
  const { execute: execDeleteGoal } = useDeleteGoal();
  const { execute: execUpdateGoal } = useUpdateGoal();

  const [isGoalDrawerOpen, setIsGoalDrawerOpen] = useState<boolean>(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState<boolean>(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);
  const [selectedTask, setSelectedTask] = useState<KanbanTask | null>(null);

  const taskMutations = useDetailTaskMutations({
    tasks,
    setTasks,
    detailTask: selectedTask,
    setDetailTask: setSelectedTask,
    goals: goalsForForm,
    onChanged: () => refetchStats(),
  });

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

  return (
    <GoalDetailPresenter
      goalId={goalId}
      goal={goal}
      tasks={tasks}
      stats={stats}
      goalsForForm={goalsForForm}
      isLoading={isLoading}
      isGoalDrawerOpen={isGoalDrawerOpen}
      isGoalModalOpen={isGoalModalOpen}
      isTaskModalOpen={isTaskModalOpen}
      selectedTask={selectedTask}
      onOpenGoalDrawer={() => setIsGoalDrawerOpen(true)}
      onCloseGoalDrawer={() => setIsGoalDrawerOpen(false)}
      onOpenGoalModal={() => setIsGoalModalOpen(true)}
      onCloseGoalModal={() => setIsGoalModalOpen(false)}
      onOpenTaskModal={() => setIsTaskModalOpen(true)}
      onCloseTaskModal={() => setIsTaskModalOpen(false)}
      onSetSelectedTask={setSelectedTask}
      onDeleteGoal={handleDeleteGoal}
      onUpdateGoal={handleUpdateGoal}
      onChangeGoalStatus={handleChangeGoalStatus}
      onCreateTask={handleCreateTask}
      onUpdateField={taskMutations.updateField}
      onDeleteTaskById={taskMutations.remove}
      onToggleTaskStatus={taskMutations.toggleStatus}
    />
  );
};
