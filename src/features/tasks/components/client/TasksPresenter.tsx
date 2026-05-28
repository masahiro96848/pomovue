"use client";

import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useEffect, useRef } from "react";

import { CALENDAR_VIEW_MODE, type CalendarViewMode } from "@features/tasks/constants/time-grid";
import { snapPxToHourMinute } from "@features/tasks/lib/snap-time";
import {
  formatShortDayLabel,
  getInitialScrollTopPx,
  getTopPxFromStartTime,
} from "@features/tasks/lib/time-grid";

import { TodayPomodoroProgress } from "../ui/header/TodayPomodoroProgress";
import { TaskDetailPopover } from "../ui/task-detail/TaskDetailPopover";
import { TaskFormModal } from "../ui/task-form/TaskFormModal";
import { TodayBanner } from "../ui/today-banner/TodayBanner";
import { CalendarHeader } from "../ui/today-calendar/CalendarHeader";
import type { DayDroppableData } from "../ui/today-calendar/DayEventsColumn";
import { FewDaysTimeGrid } from "../ui/today-calendar/FewDaysTimeGrid";
import { SidePanel } from "../ui/today-calendar/SidePanel";
import type { TaskBlockDragData } from "../ui/today-calendar/TaskBlock";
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
  anchorDate: string;
  todayStr: string;
  visibleDateStrings: string[];
  tasksByDate: Record<string, KanbanTask[]>;
  inboxTasks: KanbanTask[];
  goals: GoalTreeItem[];
  onPrev: () => void;
  onNext: () => void;
  onJumpToToday: () => void;
  onTaskClick: (task: KanbanTask) => void;
  onClickSlot: (dateStr: string, startHourMinute: string) => void;
  onMoveTask: (taskId: string, dateStr: string, startHourMinute: string) => void;
  onResizeTask: (taskId: string, endHourMinute: string) => void;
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

const buildRangeLabel = (viewMode: CalendarViewMode, visibleDateStrings: string[]): string => {
  if (viewMode === CALENDAR_VIEW_MODE.TODAY) {
    return formatShortDayLabel(visibleDateStrings[0] ?? "");
  }
  const first = visibleDateStrings[0];
  const last = visibleDateStrings[visibleDateStrings.length - 1];
  if (!first || !last) return "";
  return `${formatShortDayLabel(first)} – ${formatShortDayLabel(last)}`;
};

export const TasksPresenter = ({
  loading,
  viewMode,
  onChangeViewMode,
  anchorDate,
  todayStr,
  visibleDateStrings,
  tasksByDate,
  inboxTasks,
  goals,
  onPrev,
  onNext,
  onJumpToToday,
  onTaskClick,
  onClickSlot,
  onMoveTask,
  onResizeTask,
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

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  const handleDragEnd = (event: DragEndEvent): void => {
    const { active, over, delta } = event;
    const data = active.data.current as TaskBlockDragData | undefined;
    if (!data?.task.scheduledStartTime) return;

    if (data.kind === "move") {
      const overData = over?.data.current as DayDroppableData | undefined;
      const targetDateStr = overData?.dateStr ?? data.task.scheduledDate?.slice(0, 10);
      if (!targetDateStr) return;

      const oldTop = getTopPxFromStartTime(data.task.scheduledStartTime);
      const newStartHM = snapPxToHourMinute(oldTop + delta.y);
      onMoveTask(data.task.id, targetDateStr, newStartHM);
      return;
    }

    if (data.kind === "resize" && data.task.scheduledEndTime) {
      const oldEndTop = getTopPxFromStartTime(data.task.scheduledEndTime);
      const newEndHM = snapPxToHourMinute(oldEndTop + delta.y);
      onResizeTask(data.task.id, newEndHM);
    }
  };

  if (loading) {
    return (
      <div className="w-full px-4 py-4 sm:px-6">
        <div className="bg-muted h-[760px] animate-pulse rounded-xl" />
      </div>
    );
  }

  const rangeLabel = buildRangeLabel(viewMode, visibleDateStrings);
  const isTodayView = viewMode === CALENDAR_VIEW_MODE.TODAY;
  const days = visibleDateStrings.map((dateStr) => ({
    dateStr,
    tasks: tasksByDate[dateStr] ?? [],
    isToday: dateStr === todayStr,
  }));
  const scheduledTasksForToday = tasksByDate[anchorDate] ?? [];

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

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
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
