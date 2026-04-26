"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  PiArrowLeft,
  PiCalendarDotsDuotone,
  PiFlagDuotone,
  PiPencilSimpleDuotone,
  PiTrashDuotone,
} from "react-icons/pi";
import { toast } from "sonner";

import { getWeekDateStrings } from "@features/dashboard/hooks/useKanbanColumns";

import { showErrorToast } from "@lib/api-client";

import { useCreateMilestone } from "../../hooks/mutation/useCreateMilestone";
import { useCreateTask } from "../../hooks/mutation/useCreateTask";
import { useDeleteGoal } from "../../hooks/mutation/useDeleteGoal";
import { useDeleteTask } from "../../hooks/mutation/useDeleteTask";
import { useUpdateGoal } from "../../hooks/mutation/useUpdateGoal";
import { useUpdateMilestone } from "../../hooks/mutation/useUpdateMilestone";
import { useUpdateTask } from "../../hooks/mutation/useUpdateTask";
import { useGetGoal } from "../../hooks/query/useGetGoal";
import { useGetMilestones } from "../../hooks/query/useGetMilestones";
import { useGetTasks } from "../../hooks/query/useGetTasks";
import { GoalFormModal } from "../ui/GoalFormModal";
import { MilestoneFormModal } from "../ui/MilestoneFormModal";
import { MilestoneToolbar } from "../ui/MilestoneToolbar";
import { TaskFormModal } from "../ui/TaskFormModal";
import { TaskListSection } from "../ui/TaskListSection";

import type { Goal } from "../../types/goal";
import type { Milestone } from "../../types/milestone";
import type { Task } from "../../types/task";
import type { MilestoneFilter } from "../ui/TaskListSection";
import type { CreateMilestoneInput } from "@external/dto/milestone/milestone.dto";
import type { CreateTaskInput } from "@external/dto/task/task.dto";

type Props = {
  goalId: string;
};

const STATUS_CONFIG: Record<Goal["status"], { label: string }> = {
  active: { label: "進行中" },
  completed: { label: "完了" },
  archived: { label: "アーカイブ" },
};

const DEFAULT_GOAL_COLOR = "#6B7280";

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.slice(0, 10).split("-");
  return `${y}/${m}/${d}`;
}

export function GoalDetailPresenter({ goalId }: Props) {
  const router = useRouter();

  // --- データ取得（hooks） ---
  const { data: goal, isLoading: goalLoading, refetch: refetchGoal } = useGetGoal(goalId);
  const {
    data: milestones,
    isLoading: milestonesLoading,
    refetch: refetchMilestones,
  } = useGetMilestones(goalId);
  const { data: tasks, isLoading: tasksLoading, refetch: refetchTasks } = useGetTasks(goalId);

  const isLoading = goalLoading || milestonesLoading || tasksLoading;

  // --- ミューテーション（hooks） ---
  const { execute: execCreateMilestone } = useCreateMilestone();
  const { execute: execCreateTask } = useCreateTask();
  const { execute: execDeleteGoal } = useDeleteGoal();
  const { execute: execDeleteTask } = useDeleteTask();
  const { execute: execUpdateGoal } = useUpdateGoal();
  const { execute: execUpdateMilestone } = useUpdateMilestone();
  const { execute: execUpdateTask } = useUpdateTask();

  // --- モーダル状態 ---
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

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
    if (!window.confirm(`「${goal.name}」を削除しますか？`)) return;
    try {
      await execDeleteGoal(goal.id);
      toast.success("ゴールを削除しました");
      router.push("/goals");
    } catch (e: unknown) {
      showErrorToast(e, "ゴールの削除に失敗しました");
    }
  };

  const handleUpdateGoal = async (data: Record<string, unknown>) => {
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

  // --- タスク操作 ---
  const handleCreateTask = async (data: CreateTaskInput) => {
    try {
      await execCreateTask(data);
      toast.success("タスクを追加しました");
      setIsTaskModalOpen(false);
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "タスクの作成に失敗しました");
    }
  };

  const handleUpdateTask = async (data: CreateTaskInput) => {
    if (!editingTask) return;
    try {
      // ステータスはフォームの radio から取得
      const statusEl = document.querySelector<HTMLInputElement>(
        'input[name="task-status-radio"]:checked',
      );
      const input: Record<string, unknown> = { ...data };
      if (statusEl) input.status = statusEl.value;
      await execUpdateTask(editingTask.id, input);
      toast.success("タスクを更新しました");
      setEditingTask(null);
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "タスクの更新に失敗しました");
    }
  };

  const handleDeleteTask = async (task: Task) => {
    if (!window.confirm(`「${task.title}」を削除しますか？`)) return;
    try {
      await execDeleteTask(task.id);
      toast.success("タスクを削除しました");
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "タスクの削除に失敗しました");
    }
  };

  // --- 今週に追加 ---
  const weekDates = useMemo(() => getWeekDateStrings(new Date()), []);
  const mondayStr = weekDates["mon"]!;
  const sundayStr = weekDates["sun"]!;

  const weekTaskIds = useMemo(() => {
    const ids = new Set<string>();
    for (const t of tasks) {
      if (t.scheduledDate) {
        const d = t.scheduledDate.slice(0, 10);
        if (d >= mondayStr && d <= sundayStr) {
          ids.add(t.id);
        }
      }
    }
    return ids;
  }, [tasks, mondayStr, sundayStr]);

  const handleAddToWeek = async (task: Task) => {
    try {
      await execUpdateTask(task.id, { scheduledDate: mondayStr });
      toast.success("今週のタスクに追加しました");
      reload();
    } catch (e: unknown) {
      showErrorToast(e, "タスクの追加に失敗しました");
    }
  };

  // --- 派生値 ---
  const doneCount = tasks.filter((t) => t.status === "done").length;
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
              <span className="text-[11px] font-semibold tracking-[0.16em] text-white/80 uppercase">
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
              onClick={() => setIsMilestoneModalOpen(true)}
              aria-label="マイルストーン一覧"
              className="inline-flex items-center gap-1 rounded-lg border border-white/30 bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/25"
            >
              <PiFlagDuotone className="size-3.5" />
              {milestones.length}
            </button>
            <button
              onClick={() => setIsGoalModalOpen(true)}
              aria-label="ゴールを編集"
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
              <span className="text-[10px] font-semibold tracking-[0.16em] uppercase">
                Progress
              </span>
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
          milestones={milestones}
          milestoneFilter={milestoneFilter}
          onMilestoneFilterChange={setMilestoneFilter}
          onAddTask={() => setIsTaskModalOpen(true)}
          onAddMilestone={() => setIsMilestoneModalOpen(true)}
        />

        <TaskListSection
          tasks={tasks}
          milestones={milestones}
          milestoneFilter={milestoneFilter}
          goalColor={goal.color}
          onEdit={setEditingTask}
          onDelete={handleDeleteTask}
          onCreateTask={() => setIsTaskModalOpen(true)}
          onAddToWeek={handleAddToWeek}
          weekTaskIds={weekTaskIds}
        />
      </div>

      {/* モーダル群 */}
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
    </div>
  );
}
