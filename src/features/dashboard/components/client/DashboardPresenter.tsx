"use client";

import { DashboardTaskFormModal } from "@features/dashboard/components/ui/DashboardTaskFormModal";
import { TaskDetailPopover } from "@features/dashboard/components/ui/TaskDetailPopover";
import { TodayPomodoroProgress } from "@features/dashboard/components/ui/TodayPomodoroProgress";
import { WeeklyGoalProgress } from "@features/dashboard/components/ui/WeeklyGoalProgress";
import { WeeklyKanbanBoard } from "@features/dashboard/components/ui/WeeklyKanbanBoard";
import { StreakBadge } from "@features/insights/components/ui/StreakBadge";

import type { CreateTaskInput } from "@external/dto/task/task.dto";
import type { DashboardTask, KanbanColumnId } from "@features/dashboard/types/dashboard";
import type { Goal } from "@features/goals/list/types/goal";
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
  editingTask: DashboardTask | null;
  defaultScheduledDate: string | undefined;
  detailTask: DashboardTask | null;
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
  onTaskClick: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onEditFromDetail: () => void;
  onDeleteTask: (taskId: string) => void;
  onSubmitTask: (data: CreateTaskInput, keepOpen?: boolean) => Promise<void>;
  onCloseModal: () => void;
  onCloseDetail: () => void;
};

export function DashboardPresenter({
  loading,
  columns,
  todayStr,
  weekStart,
  weekEnd,
  estimatedTotal,
  goals,
  modalOpen,
  modalKey,
  editingTask,
  defaultScheduledDate,
  detailTask,
  onMoveTask,
  onToggleTaskStatus,
  onTaskClick,
  onAddTask,
  onEditFromDetail,
  onDeleteTask,
  onSubmitTask,
  onCloseModal,
  onCloseDetail,
}: Props) {
  if (loading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <div className="bg-muted h-7 w-40 animate-pulse rounded" />
            <div className="bg-muted h-4 w-56 animate-pulse rounded" />
          </div>
        </div>
        <div className="grid grid-cols-5 gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="bg-muted h-64 animate-pulse rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-3 sm:gap-6 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">ダッシュボード</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            タスクをドラッグして日付に割り当てましょう
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <StreakBadge />
          <WeeklyGoalProgress weekStart={weekStart} weekEnd={weekEnd} />
          <TodayPomodoroProgress todayStr={todayStr} estimatedTotal={estimatedTotal} />
        </div>
      </div>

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

      <DashboardTaskFormModal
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
