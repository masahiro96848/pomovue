"use client";

import {
  DndContext,
  type DragEndEvent,
  type SensorDescriptor,
  type SensorOptions,
} from "@dnd-kit/core";
import { useEffect, useRef } from "react";

import { type CalendarViewMode } from "@features/tasks/constants/time-grid";
import { getInitialScrollTopPx } from "@features/tasks/lib/time-grid";

import { TodayPomodoroProgress } from "../ui/header/TodayPomodoroProgress";
import { TaskDetailPopover } from "../ui/task-detail/TaskDetailPopover";
import { TaskFormModal } from "../ui/task-form/TaskFormModal";
import { TodayBanner } from "../ui/today-banner/TodayBanner";
import { CalendarHeader } from "../ui/today-calendar/CalendarHeader";
import { FewDaysTimeGrid, type CalendarDay } from "../ui/today-calendar/FewDaysTimeGrid";
import { SidePanel } from "../ui/today-calendar/SidePanel";
import { TimeGrid } from "../ui/today-calendar/TimeGrid";

import { StreakBadge } from "@features/insights/components/ui/StreakBadge";

import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { GoalTreeItem } from "@features/tasks/types/goal-tree";
import type { KanbanTask } from "@features/tasks/types/kanban";

type Props = {
  loading: boolean;
  viewMode: CalendarViewMode;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  todayStr: string;
  rangeLabel: string;
  isTodayView: boolean;
  days: CalendarDay[];
  scheduledTasksForToday: KanbanTask[];
  anchorDate: string;
  inboxTasks: KanbanTask[];
  goals: GoalTreeItem[];
  onPrev: () => void;
  onNext: () => void;
  onJumpToToday: () => void;
  onTaskClick: (task: KanbanTask) => void;
  onClickSlot: (dateStr: string, startHourMinute: string) => void;
  dndSensors: SensorDescriptor<SensorOptions>[];
  onDragEnd: (event: DragEndEvent) => void;
  defaultScheduledDate: string | undefined;
  defaultStartHourMinute: string | undefined;
  detailTask: KanbanTask | null;
  onCloseDetail: () => void;
  onUpdateTaskField: (taskId: string, partial: UpdateTaskInput) => Promise<void>;
  onToggleTaskStatus: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  goalsForForm: Goal[];
  modalOpen: boolean;
  modalKey: number;
  editingTask: KanbanTask | null;
  onSubmitTask: (data: UpdateTaskInput, keepOpen?: boolean) => Promise<void>;
  onCloseModal: () => void;
};

export const TasksPresenter = ({
  loading,
  viewMode,
  onChangeViewMode,
  todayStr,
  rangeLabel,
  isTodayView,
  days,
  scheduledTasksForToday,
  anchorDate,
  inboxTasks,
  goals,
  onPrev,
  onNext,
  onJumpToToday,
  onTaskClick,
  onClickSlot,
  dndSensors,
  onDragEnd,
  defaultScheduledDate,
  defaultStartHourMinute,
  detailTask,
  onCloseDetail,
  onUpdateTaskField,
  onToggleTaskStatus,
  onDeleteTask,
  goalsForForm,
  modalOpen,
  modalKey,
  editingTask,
  onSubmitTask,
  onCloseModal,
}: Props) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (loading) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = getInitialScrollTopPx(new Date());
  }, [loading]);

  if (loading) {
    return (
      <div className="w-full px-4 py-4 sm:px-6">
        <div className="bg-muted h-[760px] animate-pulse rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-3.5rem)] w-full max-w-7xl flex-col">
      <TodayBanner />
      <div className="border-border flex items-center justify-between gap-3 border-b px-3 py-2 sm:px-6 sm:py-3">
        <CalendarHeader
          viewMode={viewMode}
          onChangeViewMode={onChangeViewMode}
          rangeLabel={rangeLabel}
          onPrev={onPrev}
          onNext={onNext}
          onJumpToToday={onJumpToToday}
        />
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:block">
            <StreakBadge />
          </div>
          <TodayPomodoroProgress todayStr={todayStr} />
        </div>
      </div>

      <DndContext sensors={dndSensors} onDragEnd={onDragEnd}>
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(0,1fr)_380px]">
          <div ref={scrollRef} className="overflow-y-auto">
            {isTodayView ? (
              <div className="mx-auto w-full md:max-w-3xl">
                <TimeGrid
                  dateStr={anchorDate}
                  scheduledTasks={scheduledTasksForToday}
                  onTaskClick={onTaskClick}
                  onClickSlot={onClickSlot}
                />
              </div>
            ) : (
              <FewDaysTimeGrid days={days} onTaskClick={onTaskClick} onClickSlot={onClickSlot} />
            )}
          </div>
          <div className="hidden md:block">
            <SidePanel inboxTasks={inboxTasks} goals={goals} onTaskClick={onTaskClick} />
          </div>
        </div>
      </DndContext>

      <TaskDetailPopover
        task={detailTask}
        open={detailTask !== null}
        onClose={onCloseDetail}
        goals={goalsForForm}
        onUpdateField={onUpdateTaskField}
        onToggleStatus={onToggleTaskStatus}
        onDelete={onDeleteTask}
      />

      <TaskFormModal
        key={modalKey}
        open={modalOpen}
        onClose={onCloseModal}
        onSubmit={onSubmitTask}
        goals={goalsForForm}
        task={editingTask}
        defaultScheduledDate={defaultScheduledDate}
        defaultStartHourMinute={defaultStartHourMinute}
      />
    </div>
  );
};
