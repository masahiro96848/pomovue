"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  PiArrowLeft,
  PiCalendarDotsDuotone,
  PiPencilSimpleDuotone,
  PiTrashDuotone,
} from "react-icons/pi";
import { toast } from "sonner";

import { GOAL_STATUS, MILESTONE_STATUS, TASK_STATUS } from "@features/goals/constants";
import {
  getActivePomodoroGoalId,
  getActivePomodoroTaskId,
} from "@features/pomodoroTimer/lib/pomodoro-storage";
import { showErrorToast } from "@lib/api-client";
import { formatDate } from "@shared/lib/date";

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
import { GoalDetailDrawer } from "../ui/GoalDetailDrawer";
import { GoalFormModal } from "../ui/GoalFormModal";
import { MilestoneDrawer } from "../ui/MilestoneDrawer";
import { MilestoneFormModal } from "../ui/MilestoneFormModal";
import { MilestoneToolbar } from "../ui/MilestoneToolbar";
import { TaskDetailDrawer } from "../ui/TaskDetailDrawer";
import { TaskFormModal } from "../ui/TaskFormModal";
import { TaskListSection } from "../ui/TaskListSection";

import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { CreateMilestoneInput } from "@external/dto/milestone/milestone.dto";
import type { CreateTaskInput, UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal, GoalStatus } from "../../types/goal";
import type { Milestone, MilestoneStatus } from "../../types/milestone";
import type { Task, TaskStatus } from "../../types/task";
import type { MilestoneFilter } from "../ui/TaskListSection";

type Props = {
  goalId: string;
};

const STATUS_CONFIG: Record<Goal["status"], { label: string }> = {
  active: { label: "進行中" },
  completed: { label: "完了" },
  archived: { label: "アーカイブ" },
};

const DEFAULT_GOAL_COLOR = "#6B7280";

export function GoalDetailPresenter({ goalId }: Props) {
  const router = useRouter();

  // --- データ取得（hooks） ---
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

  // --- ミューテーション（hooks） ---
  const { execute: execCreateMilestone } = useCreateMilestone();
  const { execute: execCreateTask } = useCreateTask();
  const { execute: execDeleteGoal } = useDeleteGoal();
  const { execute: execDeleteMilestone } = useDeleteMilestone();
  const { execute: execDeleteTask } = useDeleteTask();
  const { execute: execUpdateGoal } = useUpdateGoal();
  const { execute: execUpdateMilestone } = useUpdateMilestone();
  const { execute: execUpdateTask } = useUpdateTask();

  // --- モーダル・Drawer状態 ---
  const [isGoalDrawerOpen, setIsGoalDrawerOpen] = useState<boolean>(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState<boolean>(false);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState<boolean>(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isMilestoneDrawerOpen, setIsMilestoneDrawerOpen] = useState<boolean>(false);

  // --- フィルター ---
  const [milestoneFilter, setMilestoneFilter] = useState<MilestoneFilter>(null);

  const reload = () => {
    refetchGoal();
    refetchMilestones();
    refetchTasks();
  };

  // --- ゴール操作 ---
  const handleDeleteGoal = async () => {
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

  const handleChangeGoalStatus = async (_goal: Goal, status: GoalStatus) => {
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
  const handleCreateMilestone = async (data: CreateMilestoneInput) => {
    try {
      await execCreateMilestone(goalId, data);
      toast.success("マイルストーンを作成しました");
      setIsMilestoneModalOpen(false);
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "マイルストーンの作成に失敗しました");
    }
  };

  const handleUpdateMilestone = async (data: CreateMilestoneInput) => {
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

  const handleDeleteMilestone = async (milestone: Milestone) => {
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

  const handleChangeMilestoneStatus = async (milestone: Milestone, status: MilestoneStatus) => {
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

  const handleDeleteTask = async (task: Task) => {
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

  const handleChangeTaskStatus = async (task: Task, status: TaskStatus) => {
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

  // --- 派生値 ---
  const doneCount = tasks.filter((t) => t.status === TASK_STATUS.DONE).length;
  const totalCount = tasks.length;
  const pct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  // --- ローディング・エラー ---
  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-6">
        <div className="text-muted-foreground py-12 text-center text-sm">読み込み中...</div>
      </div>
    );
  }

  if (!goal) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-6">
        <Link
          href="/goals"
          className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
        >
          <PiArrowLeft className="size-4" />
          ゴール一覧
        </Link>
        <div className="text-muted-foreground py-12 text-center text-sm">
          ゴールが見つかりません
        </div>
      </div>
    );
  }

  const color = goal.color ?? DEFAULT_GOAL_COLOR;
  const statusCfg = STATUS_CONFIG[goal.status];
  const startDate = goal.startDate ? formatDate(goal.startDate) : null;
  const endDate = goal.endDate ? formatDate(goal.endDate) : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-6">
      {/* 戻るリンク */}
      <Link
        href="/goals"
        className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
      >
        <PiArrowLeft className="size-4" />
        ゴール一覧
      </Link>

      {/* バナー */}
      <section className="relative mb-6 overflow-hidden rounded-2xl p-5 sm:p-6">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color}, #000 22%))`,
          }}
        />
        <div className="absolute -top-16 -right-16 size-64 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 -left-12 size-64 rounded-full bg-black/10" />
        <div className="absolute top-1/2 right-1/3 size-32 rounded-full bg-white/5" />

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="mb-3 flex items-center gap-2">
              <span className="text-xs font-semibold tracking-[0.16em] text-white/80 uppercase">
                {statusCfg.label}
              </span>
            </div>

            <h1 className="min-w-0 text-xl leading-tight font-bold tracking-tight text-white drop-shadow-sm sm:text-2xl">
              {goal.name}
            </h1>

            {goal.description && (
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-white/85">
                {goal.description}
              </p>
            )}

            {(startDate || endDate) && (
              <div className="mt-3 flex items-center gap-1.5 text-xs text-white/80">
                <PiCalendarDotsDuotone className="size-3.5" />
                <span>
                  {startDate ?? "—"} 〜 {endDate ?? "—"}
                </span>
              </div>
            )}
          </div>

          {/* アクションボタン */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => setIsGoalDrawerOpen(true)}
              aria-label="ゴール詳細"
              className="inline-flex size-8 items-center justify-center rounded-lg border border-white/30 bg-white/15 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/25"
            >
              <PiPencilSimpleDuotone className="size-3.5" />
            </button>
            <button
              onClick={handleDeleteGoal}
              aria-label="ゴールを削除"
              className="hover:bg-destructive/60 inline-flex size-8 items-center justify-center rounded-lg border border-white/30 bg-white/15 text-white backdrop-blur-sm transition-colors duration-150"
            >
              <PiTrashDuotone className="size-3.5" />
            </button>
          </div>
        </div>

        {/* プログレスバー */}
        {totalCount > 0 && (
          <div className="relative z-10 mt-4 border-t border-white/20 pt-3">
            <div className="flex items-center justify-between text-xs text-white/80">
              <span className="text-xs font-semibold tracking-[0.16em] uppercase">Progress</span>
              <span>
                <span className="font-bold text-white">{doneCount}</span>/{totalCount}{" "}
                <span className="font-bold text-white">{pct}%</span>
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* メイン：タスク */}
      <div className="flex flex-col gap-4">
        <MilestoneToolbar
          milestoneCount={milestones.length}
          onAddTask={() => setIsTaskModalOpen(true)}
          onAddMilestone={() => setIsMilestoneModalOpen(true)}
          onOpenMilestoneDrawer={() => setIsMilestoneDrawerOpen(true)}
        />

        <TaskListSection
          tasks={tasks}
          milestones={milestones}
          milestoneFilter={milestoneFilter}
          goalColor={goal.color}
          onEdit={setEditingTask}
          onDelete={handleDeleteTask}
          onCreateTask={() => setIsTaskModalOpen(true)}
          onTaskClick={setSelectedTask}
        />
      </div>

      {/* Drawer・モーダル群 */}
      <GoalDetailDrawer
        goal={goal}
        open={isGoalDrawerOpen}
        onClose={() => setIsGoalDrawerOpen(false)}
        onEdit={() => {
          setIsGoalDrawerOpen(false);
          setIsGoalModalOpen(true);
        }}
        onDelete={() => {
          setIsGoalDrawerOpen(false);
          handleDeleteGoal();
        }}
        onChangeStatus={handleChangeGoalStatus}
      />

      <GoalFormModal
        open={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        onSubmit={handleUpdateGoal}
        goal={goal}
      />

      <MilestoneFormModal
        open={isMilestoneModalOpen}
        onClose={() => setIsMilestoneModalOpen(false)}
        onSubmit={handleCreateMilestone}
      />

      <MilestoneFormModal
        open={!!editingMilestone}
        onClose={() => setEditingMilestone(null)}
        onSubmit={handleUpdateMilestone}
        milestone={editingMilestone}
      />

      <TaskFormModal
        open={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmit={handleCreateTask}
        goalId={goalId}
        milestones={milestones}
        initialMilestoneId={milestoneFilter ?? undefined}
      />

      <TaskFormModal
        open={!!editingTask}
        onClose={() => setEditingTask(null)}
        onSubmit={handleUpdateTask}
        goalId={goalId}
        milestones={milestones}
        task={editingTask}
      />

      <TaskDetailDrawer
        open={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        task={selectedTask}
        milestones={milestones}
        onEdit={(t) => {
          setSelectedTask(null);
          setEditingTask(t);
        }}
        onDelete={(t) => {
          setSelectedTask(null);
          handleDeleteTask(t);
        }}
        onChangeStatus={handleChangeTaskStatus}
      />

      <MilestoneDrawer
        open={isMilestoneDrawerOpen}
        onClose={() => setIsMilestoneDrawerOpen(false)}
        milestones={milestones}
        tasks={tasks}
        onSelectMilestone={setMilestoneFilter}
        onEdit={(m) => {
          setIsMilestoneDrawerOpen(false);
          setEditingMilestone(m);
        }}
        onDelete={handleDeleteMilestone}
        onChangeStatus={handleChangeMilestoneStatus}
      />
    </div>
  );
}
