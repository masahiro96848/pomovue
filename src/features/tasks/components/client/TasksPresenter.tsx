"use client";

import { PiPlusBold } from "react-icons/pi";

import { StreakBadge } from "@features/insights/components/ui/StreakBadge";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { Button } from "@shared/components/ui/Button";
import { TodayPomodoroProgress } from "../ui/dashboard/TodayPomodoroProgress";
import { WeeklyReviewBanner } from "../ui/dashboard/WeeklyReviewBanner";
import { WeeklyKanbanBoard } from "../ui/kanban/WeeklyKanbanBoard";
import { TaskDetailPopover } from "../ui/task-detail/TaskDetailPopover";
import { TaskFormModal } from "../ui/task-form/TaskFormModal";

import { COLUMN_ID } from "../../constants";

import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { BannerState } from "@features/tasks/hooks/query/useGetReviewReadiness";
import type { KanbanColumnId, KanbanTask } from "@features/tasks/types/kanban";
import type { WeeklyColumn } from "../../hooks/useWeeklyKanban";

type Props = {
  loading: boolean;
  columns: WeeklyColumn[];
  todayStr: string;
  weekStart: string;
  weekEnd: string;
  estimatedTotal: number;
  goals: Goal[];
  modalOpen: boolean;
  modalKey: number;
  editingTask: KanbanTask | null;
  defaultScheduledDate: string | undefined;
  detailTask: KanbanTask | null;
  bannerState: BannerState;
  remainingPomodoros: number;
  remainingActiveDays: number;
  reviewId: string;
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
  onTaskClick: (task: KanbanTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onEditFromDetail: () => void;
  onDeleteTask: (taskId: string) => void;
  onSubmitTask: (data: UpdateTaskInput, keepOpen?: boolean) => Promise<void>;
  onCloseModal: () => void;
  onCloseDetail: () => void;
  onDismissBanner: () => void;
};

export function TasksPresenter({
  loading,
  columns,
  todayStr,
  estimatedTotal,
  goals,
  modalOpen,
  modalKey,
  editingTask,
  defaultScheduledDate,
  detailTask,
  bannerState,
  remainingPomodoros,
  remainingActiveDays,
  reviewId,
  onMoveTask,
  onToggleTaskStatus,
  onTaskClick,
  onAddTask,
  onEditFromDetail,
  onDeleteTask,
  onSubmitTask,
  onCloseModal,
  onCloseDetail,
  onDismissBanner,
}: Props) {
  if (loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="bg-muted h-3.5 w-12 animate-pulse rounded" />
            <div className="bg-muted h-7 w-24 animate-pulse rounded" />
            <div className="bg-muted h-4 w-64 animate-pulse rounded" />
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-muted h-8 w-24 animate-pulse rounded-lg" />
            <div className="bg-muted h-8 w-32 animate-pulse rounded-lg" />
          </div>
        </div>
        {/* モバイル: タブ + 1カラム */}
        <div className="flex flex-col gap-3 sm:hidden">
          <div className="flex gap-1.5">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="bg-muted h-8 w-14 animate-pulse rounded-lg" />
            ))}
          </div>
          <div className="bg-muted h-64 animate-pulse rounded-xl" />
        </div>
        {/* デスクトップ: 5カラムグリッド */}
        <div className="hidden gap-3 sm:grid sm:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="bg-muted h-64 animate-pulse rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <PageHeader
        englishLabel="Tasks"
        title="タスク"
        description="週間ボードでタスクを整理し、ポモドーロで集中しよう。"
        action={
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <StreakBadge />
            <TodayPomodoroProgress todayStr={todayStr} estimatedTotal={estimatedTotal} />
          </div>
        }
      />

      <WeeklyReviewBanner
        bannerState={bannerState}
        remainingPomodoros={remainingPomodoros}
        remainingActiveDays={remainingActiveDays}
        reviewId={reviewId}
        onDismiss={onDismissBanner}
      />

      {columns.every((col) => col.tasks.length === 0) && (
        <div className="border-border bg-card mb-6 rounded-xl border p-8 text-center">
          <span className="mb-3 block text-4xl">🍅</span>
          <h2 className="text-foreground mb-2 text-lg font-bold">最初のタスクを追加しよう!</h2>
          <p className="text-muted-foreground mb-5 text-sm leading-relaxed">
            タスクを追加してポモドーロで
            <br className="sm:hidden" />
            集中してみましょう。
          </p>
          <Button onClick={() => onAddTask(COLUMN_ID.UNASSIGNED)}>
            <PiPlusBold className="size-4" />
            タスクを追加する
          </Button>
        </div>
      )}

      <WeeklyKanbanBoard
        columns={columns}
        onMoveTask={onMoveTask}
        onTaskClick={onTaskClick}
        onAddTask={onAddTask}
        onToggleTaskStatus={onToggleTaskStatus}
      />

      <TaskDetailPopover
        task={detailTask}
        open={detailTask !== null}
        onClose={onCloseDetail}
        onEdit={onEditFromDetail}
        onToggleStatus={onToggleTaskStatus}
        onDelete={onDeleteTask}
      />

      <TaskFormModal
        key={modalKey}
        open={modalOpen}
        onClose={onCloseModal}
        onSubmit={onSubmitTask}
        goals={goals}
        task={editingTask}
        defaultScheduledDate={defaultScheduledDate}
      />
    </div>
  );
}
