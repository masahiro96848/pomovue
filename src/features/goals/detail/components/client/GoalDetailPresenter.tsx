import Link from "next/link";
import { PiArrowLeft, PiCalendarDotsDuotone, PiInfoDuotone, PiTrashDuotone } from "react-icons/pi";

import { PageLoading } from "@shared/components/shared/PageLoading";

import { TASK_STATUS } from "@features/goals/constants";
import { formatDate } from "@shared/lib/date";

import { GoalDetailDrawer } from "../ui/goal/GoalDetailDrawer";
import { GoalFormModal } from "../ui/goal/GoalFormModal";
import { MilestoneDrawer } from "../ui/milestone/MilestoneDrawer";
import { MilestoneFormModal } from "../ui/milestone/MilestoneFormModal";
import { MilestoneToolbar } from "../ui/milestone/MilestoneToolbar";
import { TaskDetailDrawer } from "../ui/task/TaskDetailDrawer";
import { TaskFormModal } from "../ui/task/TaskFormModal";
import { TaskListSection } from "../ui/task/TaskListSection";

import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { CreateMilestoneInput } from "@external/dto/milestone/milestone.dto";
import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal, GoalStatus } from "../../types/goal";
import type { Milestone, MilestoneStatus } from "../../types/milestone";
import type { Task, TaskStatus } from "../../types/task";
import type { MilestoneFilter } from "../ui/task/TaskListSection";

type Props = {
  goalId: string;
  goal: Goal | null;
  tasks: Task[];
  milestones: Milestone[];
  isLoading: boolean;

  // UI 状態
  isGoalDrawerOpen: boolean;
  isGoalModalOpen: boolean;
  isMilestoneModalOpen: boolean;
  editingMilestone: Milestone | null;
  isTaskModalOpen: boolean;
  editingTask: Task | null;
  selectedTask: Task | null;
  isMilestoneDrawerOpen: boolean;
  milestoneFilter: MilestoneFilter;

  // UI コールバック
  onOpenGoalDrawer: () => void;
  onCloseGoalDrawer: () => void;
  onOpenGoalModal: () => void;
  onCloseGoalModal: () => void;
  onOpenMilestoneModal: () => void;
  onCloseMilestoneModal: () => void;
  onSetEditingMilestone: (m: Milestone | null) => void;
  onOpenTaskModal: () => void;
  onCloseTaskModal: () => void;
  onSetEditingTask: (t: Task | null) => void;
  onSetSelectedTask: (t: Task | null) => void;
  onOpenMilestoneDrawer: () => void;
  onCloseMilestoneDrawer: () => void;
  onSetMilestoneFilter: (f: MilestoneFilter) => void;

  // ドメイン操作
  onDeleteGoal: () => void;
  onUpdateGoal: (data: UpdateGoalInput) => Promise<void>;
  onChangeGoalStatus: (goal: Goal, status: GoalStatus) => void;
  onCreateMilestone: (data: CreateMilestoneInput) => Promise<void>;
  onUpdateMilestone: (data: CreateMilestoneInput) => Promise<void>;
  onDeleteMilestone: (milestone: Milestone) => void;
  onChangeMilestoneStatus: (milestone: Milestone, status: MilestoneStatus) => void;
  onCreateTask: (data: UpdateTaskInput) => Promise<void>;
  onUpdateTask: (data: UpdateTaskInput) => Promise<void>;
  onDeleteTask: (task: Task) => void;
  onChangeTaskStatus: (task: Task, status: TaskStatus) => void;
};

const STATUS_CONFIG: Record<Goal["status"], { label: string }> = {
  active: { label: "進行中" },
  completed: { label: "完了" },
  archived: { label: "アーカイブ" },
};

const DEFAULT_GOAL_COLOR = "#6B7280";

export const GoalDetailPresenter = ({
  goalId,
  goal,
  tasks,
  milestones,
  isLoading,
  isGoalDrawerOpen,
  isGoalModalOpen,
  isMilestoneModalOpen,
  editingMilestone,
  isTaskModalOpen,
  editingTask,
  selectedTask,
  isMilestoneDrawerOpen,
  milestoneFilter,
  onOpenGoalDrawer,
  onCloseGoalDrawer,
  onOpenGoalModal,
  onCloseGoalModal,
  onOpenMilestoneModal,
  onCloseMilestoneModal,
  onSetEditingMilestone,
  onOpenTaskModal,
  onCloseTaskModal,
  onSetEditingTask,
  onSetSelectedTask,
  onOpenMilestoneDrawer,
  onCloseMilestoneDrawer,
  onSetMilestoneFilter,
  onDeleteGoal,
  onUpdateGoal,
  onChangeGoalStatus,
  onCreateMilestone,
  onUpdateMilestone,
  onDeleteMilestone,
  onChangeMilestoneStatus,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onChangeTaskStatus,
}: Props) => {
  // --- 派生値 ---
  const doneCount = tasks.filter((t) => t.status === TASK_STATUS.DONE).length;
  const totalCount = tasks.length;
  const pct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  // --- ローディング ---
  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-6">
        <PageLoading />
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
      <section className="relative mb-6 overflow-hidden rounded-2xl p-5 pb-8 sm:p-6 sm:pb-8">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color}, #000 22%))`,
          }}
        />
        <div className="absolute -top-16 -right-16 size-64 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 -left-12 size-64 rounded-full bg-black/10" />
        <div className="absolute top-1/2 right-1/3 size-32 rounded-full bg-white/5" />

        {/* アクションボタン（右上端に固定） */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            onClick={onOpenGoalDrawer}
            aria-label="ゴール詳細"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-white/30 bg-white/15 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/25"
          >
            <PiInfoDuotone className="size-3.5" />
          </button>
          <button
            onClick={onDeleteGoal}
            aria-label="ゴールを削除"
            className="hover:bg-destructive/60 inline-flex size-8 items-center justify-center rounded-lg border border-white/30 bg-white/15 text-white backdrop-blur-sm transition-colors duration-150"
          >
            <PiTrashDuotone className="size-3.5" />
          </button>
        </div>

        {/* 円サークル進捗（バナー右下） */}
        {totalCount > 0 && (
          <div className="absolute right-4 bottom-4 z-20 flex size-16 items-center justify-center sm:right-5 sm:bottom-5 sm:size-20">
            <svg viewBox="0 0 100 100" className="-rotate-90" width="100%" height="100%">
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="8"
              />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="white"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 42}
                strokeDashoffset={2 * Math.PI * 42 * (1 - pct / 100)}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-sm font-bold text-white sm:text-base">{pct}%</span>
              <span className="text-[10px] text-white/70 sm:text-xs">
                {doneCount}/{totalCount}
              </span>
            </div>
          </div>
        )}

        <div className="relative z-10">
          <div className="min-w-0 pr-20 sm:pr-24">
            <div className="mb-3 flex items-center gap-2">
              <span className="text-xs font-semibold tracking-[0.16em] text-white/80 uppercase">
                {statusCfg.label}
              </span>
            </div>

            <h1 className="min-w-0 text-xl leading-tight font-bold tracking-tight text-white drop-shadow-sm sm:text-2xl">
              {goal.name}
            </h1>

            {(startDate || endDate) && (
              <div className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-white/90 sm:text-base">
                <PiCalendarDotsDuotone className="size-4" />
                <span>
                  {startDate ?? "—"} 〜 {endDate ?? "—"}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* メイン：タスク */}
      <div className="flex flex-col gap-4">
        <MilestoneToolbar
          milestoneCount={milestones.length}
          onAddTask={onOpenTaskModal}
          onAddMilestone={onOpenMilestoneModal}
          onOpenMilestoneDrawer={onOpenMilestoneDrawer}
        />

        <TaskListSection
          tasks={tasks}
          milestones={milestones}
          milestoneFilter={milestoneFilter}
          goalColor={goal.color}
          onEdit={onSetEditingTask}
          onDelete={onDeleteTask}
          onCreateTask={onOpenTaskModal}
          onTaskClick={onSetSelectedTask}
        />
      </div>

      {/* Drawer・モーダル群 */}
      <GoalDetailDrawer
        goal={goal}
        open={isGoalDrawerOpen}
        onClose={onCloseGoalDrawer}
        onEdit={() => {
          onCloseGoalDrawer();
          onOpenGoalModal();
        }}
        onDelete={() => {
          onCloseGoalDrawer();
          onDeleteGoal();
        }}
        onChangeStatus={onChangeGoalStatus}
      />

      <GoalFormModal
        open={isGoalModalOpen}
        onClose={onCloseGoalModal}
        onSubmit={onUpdateGoal}
        goal={goal}
      />

      <MilestoneFormModal
        open={isMilestoneModalOpen}
        onClose={onCloseMilestoneModal}
        onSubmit={onCreateMilestone}
      />

      <MilestoneFormModal
        open={!!editingMilestone}
        onClose={() => onSetEditingMilestone(null)}
        onSubmit={onUpdateMilestone}
        milestone={editingMilestone}
      />

      <TaskFormModal
        open={isTaskModalOpen}
        onClose={onCloseTaskModal}
        onSubmit={onCreateTask}
        goalId={goalId}
        milestones={milestones}
        initialMilestoneId={milestoneFilter ?? undefined}
      />

      <TaskFormModal
        open={!!editingTask}
        onClose={() => onSetEditingTask(null)}
        onSubmit={onUpdateTask}
        goalId={goalId}
        milestones={milestones}
        task={editingTask}
      />

      <TaskDetailDrawer
        open={!!selectedTask}
        onClose={() => onSetSelectedTask(null)}
        task={selectedTask}
        milestones={milestones}
        onEdit={(t) => {
          onSetSelectedTask(null);
          onSetEditingTask(t);
        }}
        onDelete={(t) => {
          onSetSelectedTask(null);
          onDeleteTask(t);
        }}
        onChangeStatus={onChangeTaskStatus}
      />

      <MilestoneDrawer
        open={isMilestoneDrawerOpen}
        onClose={onCloseMilestoneDrawer}
        milestones={milestones}
        tasks={tasks}
        onSelectMilestone={onSetMilestoneFilter}
        onEdit={(m) => {
          onCloseMilestoneDrawer();
          onSetEditingMilestone(m);
        }}
        onDelete={onDeleteMilestone}
        onChangeStatus={onChangeMilestoneStatus}
      />
    </div>
  );
};
