"use client";

import { StreakBadge } from "@features/insights/components/ui/StreakBadge";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { SegmentControl } from "@shared/components/ui/SegmentControl";
import { cn } from "@shared/lib/utils";
import { GoalsDrawer } from "../ui/goals-drawer/GoalsDrawer";
import { EmptyTasksBanner } from "../ui/header/EmptyTasksBanner";
import { TodayPomodoroProgress } from "../ui/header/TodayPomodoroProgress";
import { WeeklyReviewBanner } from "../ui/header/WeeklyReviewBanner";
import { TodayBoard } from "../ui/kanban/TodayBoard";
import { WeekBoard } from "../ui/kanban/WeekBoard";
import { TaskDetailPopover } from "../ui/task-detail/TaskDetailPopover";
import { TaskFormModal } from "../ui/task-form/TaskFormModal";

import { COLUMN_ID } from "../../constants";

import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { TodayColumn } from "@features/tasks/hooks/useTodayKanban";
import type { WeekColumn } from "@features/tasks/hooks/useWeekKanban";
import type { KanbanColumnId, KanbanTask, KanbanViewMode } from "@features/tasks/types/kanban";

type Props = {
  loading: boolean;
  viewMode: KanbanViewMode;
  onChangeViewMode: (mode: KanbanViewMode) => void;
  todayColumns: TodayColumn[];
  weekColumns: WeekColumn[];
  todayStr: string;
  goals: Goal[];
  modalOpen: boolean;
  modalKey: number;
  editingTask: KanbanTask | null;
  defaultScheduledDate: string | undefined;
  detailTask: KanbanTask | null;
  isBannerVisible: boolean;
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
  goalsDrawerOpen: boolean;
  onOpenGoalsDrawer: () => void;
  onCloseGoalsDrawer: () => void;
  onAddTaskToWeek: (taskId: string, dateStr: string) => Promise<void>;
};

const VIEW_MODE_OPTIONS: { value: KanbanViewMode; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "Week" },
];

export const TasksPresenter = ({
  loading,
  viewMode,
  onChangeViewMode,
  todayColumns,
  weekColumns,
  todayStr,
  goals,
  modalOpen,
  modalKey,
  editingTask,
  defaultScheduledDate,
  detailTask,
  isBannerVisible,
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
  goalsDrawerOpen,
  onOpenGoalsDrawer,
  onCloseGoalsDrawer,
  onAddTaskToWeek,
}: Props) => {
  // 現在のビューのタスクが空かどうか
  const isCurrentViewEmpty =
    viewMode === "today"
      ? todayColumns.every((col) => col.tasks.length === 0)
      : weekColumns.every((col) => col.tasks.length === 0);

  if (loading) {
    return (
      <div
        className={cn(
          "mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-10",
          viewMode === "today" ? "max-w-7xl" : "max-w-[1600px]",
        )}
      >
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
        <div className="bg-muted mb-6 h-10 w-48 animate-pulse rounded-xl" />
        <div className="hidden gap-3 sm:grid sm:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="bg-muted h-64 animate-pulse rounded-xl" />
          ))}
        </div>
        <div className="sm:hidden">
          <div className="bg-muted h-64 animate-pulse rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-10",
        viewMode === "today" ? "max-w-7xl" : "max-w-[1600px]",
      )}
    >
      <PageHeader
        englishLabel="Tasks"
        title="タスク"
        description="週間ボードでタスクを整理し、ポモドーロで集中しよう。"
        action={
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <StreakBadge />
            <TodayPomodoroProgress todayStr={todayStr} />
          </div>
        }
      />

      <WeeklyReviewBanner isVisible={isBannerVisible} onDismiss={onDismissBanner} />

      <div className="mb-6 flex items-center justify-between">
        {goals.length > 0 ? (
          <button
            type="button"
            onClick={onOpenGoalsDrawer}
            className="border-border bg-card hover:bg-muted/80 text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium shadow-sm transition-colors"
          >
            <span className="text-base">🎯</span>
            ゴールを見る
          </button>
        ) : (
          <div />
        )}
        <div className="w-[200px]">
          <SegmentControl
            value={viewMode}
            onChange={onChangeViewMode}
            options={VIEW_MODE_OPTIONS}
          />
        </div>
      </div>

      {isCurrentViewEmpty && (
        <EmptyTasksBanner
          viewMode={viewMode}
          onAddTask={() => onAddTask(viewMode === "today" ? COLUMN_ID.TODAY : COLUMN_ID.MON)}
        />
      )}

      {viewMode === "today" ? (
        <TodayBoard
          columns={todayColumns}
          onMoveTask={onMoveTask}
          onTaskClick={onTaskClick}
          onAddTask={onAddTask}
        />
      ) : (
        <WeekBoard
          columns={weekColumns}
          onMoveTask={onMoveTask}
          onTaskClick={onTaskClick}
          onAddTask={onAddTask}
        />
      )}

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

      <GoalsDrawer
        open={goalsDrawerOpen}
        onClose={onCloseGoalsDrawer}
        onAddToWeek={onAddTaskToWeek}
      />
    </div>
  );
};
