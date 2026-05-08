"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { GOAL_STATUS, MILESTONE_STATUS, TASK_STATUS } from "@features/goals/constants";
import {
  getActivePomodoroGoalId,
  getActivePomodoroTaskId,
} from "@features/pomodoro-timer/lib/pomodoro-storage";
import { showErrorToast } from "@lib/api-client";

import { useCreateMilestone } from "../../hooks/mutation/useCreateMilestone";
import { useCreateTask } from "../../hooks/mutation/useCreateTask";
import { useDeleteGoal } from "../../hooks/mutation/useDeleteGoal";
import { useDeleteMilestone } from "../../hooks/mutation/useDeleteMilestone";
import { useDeleteTask } from "../../hooks/mutation/useDeleteTask";
import { useUpdateGoal } from "../../hooks/mutation/useUpdateGoal";
import { useUpdateMilestone } from "../../hooks/mutation/useUpdateMilestone";
import { useUpdateTask } from "../../hooks/mutation/useUpdateTask";
import { useGetGoal } from "../../hooks/query/useGetGoal";
import { useGetMilestones } from "../../hooks/query/useGetMilestones";
import { useGetTasks } from "../../hooks/query/useGetTasks";
import { GoalDetailPresenter } from "./GoalDetailPresenter";

import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { CreateMilestoneInput } from "@external/dto/milestone/milestone.dto";
import type { CreateTaskInput, UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal, GoalStatus } from "../../types/goal";
import type { Milestone, MilestoneStatus } from "../../types/milestone";
import type { Task, TaskStatus } from "../../types/task";
import type { MilestoneFilter } from "../ui/task/TaskListSection";

type Props = {
  goalId: string;
};

export const GoalDetailContainer = ({ goalId }: Props) => {
  const router = useRouter();

  // --- データ取得 ---
  const {
    data: goal,
    setData: setGoal,
    isLoading: goalLoading,
    refetch: refetchGoal,
    silentRefetch: silentRefetchGoal,
  } = useGetGoal(goalId);
  const {
    data: milestones,
    setData: setMilestones,
    isLoading: milestonesLoading,
    refetch: refetchMilestones,
    silentRefetch: silentRefetchMilestones,
  } = useGetMilestones(goalId);
  const {
    data: tasks,
    setData: setTasks,
    isLoading: tasksLoading,
    refetch: refetchTasks,
    silentRefetch: silentRefetchTasks,
  } = useGetTasks(goalId);

  const isLoading = goalLoading || milestonesLoading || tasksLoading;

  // --- ミューテーション ---
  const { execute: execCreateMilestone } = useCreateMilestone();
  const { execute: execCreateTask } = useCreateTask();
  const { execute: execDeleteGoal } = useDeleteGoal();
  const { execute: execDeleteMilestone } = useDeleteMilestone();
  const { execute: execDeleteTask } = useDeleteTask();
  const { execute: execUpdateGoal } = useUpdateGoal();
  const { execute: execUpdateMilestone } = useUpdateMilestone();
  const { execute: execUpdateTask } = useUpdateTask();

  // --- UI 状態 ---
  const [isGoalDrawerOpen, setIsGoalDrawerOpen] = useState<boolean>(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState<boolean>(false);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState<boolean>(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isMilestoneDrawerOpen, setIsMilestoneDrawerOpen] = useState<boolean>(false);
  const [milestoneFilter, setMilestoneFilter] = useState<MilestoneFilter>(null);

  const reload = (): void => {
    refetchGoal();
    refetchMilestones();
    refetchTasks();
  };

  // --- ゴール操作 ---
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

  const handleChangeGoalStatus = async (_goal: Goal, status: GoalStatus): Promise<void> => {
    setGoal((prev) => (prev ? { ...prev, status } : prev));
    try {
      await execUpdateGoal(_goal.id, { status });
      if (status === GOAL_STATUS.COMPLETED) toast.success("ゴールを完了しました");
      silentRefetchGoal();
    } catch (e: unknown) {
      showErrorToast(e, "ステータスの変更に失敗しました");
      silentRefetchGoal();
    }
  };

  // --- マイルストーン操作 ---
  const handleCreateMilestone = async (data: CreateMilestoneInput): Promise<void> => {
    try {
      await execCreateMilestone(goalId, data);
      toast.success("マイルストーンを作成しました");
      setIsMilestoneModalOpen(false);
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "マイルストーンの作成に失敗しました");
    }
  };

  const handleUpdateMilestone = async (data: CreateMilestoneInput): Promise<void> => {
    if (!editingMilestone) return;
    try {
      await execUpdateMilestone(editingMilestone.id, data);
      toast.success("マイルストーンを更新しました");
      setEditingMilestone(null);
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "マイルストーンの更新に失敗しました");
    }
  };

  const handleDeleteMilestone = async (milestone: Milestone): Promise<void> => {
    if (!window.confirm(`「${milestone.title}」を削除しますか？`)) return;
    try {
      await execDeleteMilestone(milestone.id);
      toast.success("マイルストーンを削除しました");
      if (milestoneFilter === milestone.id) setMilestoneFilter(null);
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "マイルストーンの削除に失敗しました");
    }
  };

  const handleChangeMilestoneStatus = async (
    milestone: Milestone,
    status: MilestoneStatus,
  ): Promise<void> => {
    setMilestones((prev) => prev.map((m) => (m.id === milestone.id ? { ...m, status } : m)));
    try {
      await execUpdateMilestone(milestone.id, { status });
      if (status === MILESTONE_STATUS.CLOSED) toast.success("マイルストーンを完了しました");
      silentRefetchMilestones();
    } catch (e: unknown) {
      showErrorToast(e, "ステータスの変更に失敗しました");
      silentRefetchMilestones();
    }
  };

  // --- タスク操作 ---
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
      milestones={milestones}
      isLoading={isLoading}
      isGoalDrawerOpen={isGoalDrawerOpen}
      isGoalModalOpen={isGoalModalOpen}
      isMilestoneModalOpen={isMilestoneModalOpen}
      editingMilestone={editingMilestone}
      isTaskModalOpen={isTaskModalOpen}
      editingTask={editingTask}
      selectedTask={selectedTask}
      isMilestoneDrawerOpen={isMilestoneDrawerOpen}
      milestoneFilter={milestoneFilter}
      onOpenGoalDrawer={() => setIsGoalDrawerOpen(true)}
      onCloseGoalDrawer={() => setIsGoalDrawerOpen(false)}
      onOpenGoalModal={() => setIsGoalModalOpen(true)}
      onCloseGoalModal={() => setIsGoalModalOpen(false)}
      onOpenMilestoneModal={() => setIsMilestoneModalOpen(true)}
      onCloseMilestoneModal={() => setIsMilestoneModalOpen(false)}
      onSetEditingMilestone={setEditingMilestone}
      onOpenTaskModal={() => setIsTaskModalOpen(true)}
      onCloseTaskModal={() => setIsTaskModalOpen(false)}
      onSetEditingTask={setEditingTask}
      onSetSelectedTask={setSelectedTask}
      onOpenMilestoneDrawer={() => setIsMilestoneDrawerOpen(true)}
      onCloseMilestoneDrawer={() => setIsMilestoneDrawerOpen(false)}
      onSetMilestoneFilter={setMilestoneFilter}
      onDeleteGoal={handleDeleteGoal}
      onUpdateGoal={handleUpdateGoal}
      onChangeGoalStatus={handleChangeGoalStatus}
      onCreateMilestone={handleCreateMilestone}
      onUpdateMilestone={handleUpdateMilestone}
      onDeleteMilestone={handleDeleteMilestone}
      onChangeMilestoneStatus={handleChangeMilestoneStatus}
      onCreateTask={handleCreateTask}
      onUpdateTask={handleUpdateTask}
      onDeleteTask={handleDeleteTask}
      onChangeTaskStatus={handleChangeTaskStatus}
    />
  );
};
