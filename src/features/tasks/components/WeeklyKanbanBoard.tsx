"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useCallback, useState } from "react";
import { PiCaretLeftBold, PiCaretRightBold, PiPlusBold } from "react-icons/pi";

import { KanbanCard } from "@features/dashboard/components/KanbanCard";
import { KanbanColumn } from "@features/dashboard/components/KanbanColumn";

import { cn } from "@lib/utils";

import type { WeeklyColumn } from "../hooks/useWeeklyKanban";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import type { DashboardTask, KanbanColumnId } from "@features/dashboard/types";

type Props = {
  columns: WeeklyColumn[];
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
  onEditTask: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
};

/* ─── Mobile: tab-based single-column view ─── */

function MobileTabBar({
  columns,
  activeIndex,
  onSelect,
}: {
  columns: WeeklyColumn[];
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {columns.map((col, i) => {
        const isActive = i === activeIndex;
        return (
          <button
            key={col.id}
            type="button"
            onClick={() => onSelect(i)}
            className={cn(
              "relative flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-base font-bold transition-colors",
              isActive
                ? col.isToday
                  ? "bg-primary text-white shadow-md"
                  : "bg-foreground text-background shadow-md"
                : col.isToday
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground",
            )}
          >
            <span>{col.id === "unassigned" ? "未割当" : col.label.split(" ")[0]}</span>
            {col.tasks.length > 0 && (
              <span
                className={cn(
                  "min-w-[20px] rounded-full px-1.5 text-center text-xs font-bold",
                  isActive ? "bg-white/25 text-inherit" : "bg-foreground/10 text-inherit",
                )}
              >
                {col.tasks.length}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function MobileColumnContent({
  column,
  columns,
  onEditTask,
  onAddTask,
  onToggleTaskStatus,
  onMoveTask,
}: {
  column: WeeklyColumn;
  columns: WeeklyColumn[];
  onEditTask: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
}) {
  const moveTargets = columns.filter((c) => c.id !== column.id);

  return (
    <div className="flex flex-1 flex-col">
      {/* Column header */}
      <div className="flex items-center justify-between py-2">
        <h3 className="text-base font-bold">
          {column.label}
          <span className="text-muted-foreground ml-2 text-sm font-normal">
            {column.tasks.length}件
          </span>
        </h3>
        <button
          type="button"
          onClick={() => onAddTask(column.id)}
          className="text-primary flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm font-medium"
        >
          <PiPlusBold className="size-4" />
          追加
        </button>
      </div>

      {/* Task list */}
      <div className="flex flex-1 flex-col gap-2">
        {column.tasks.length === 0 ? (
          <div className="text-muted-foreground/50 flex flex-1 items-center justify-center rounded-xl border border-dashed py-12 text-sm">
            タスクなし
          </div>
        ) : (
          <SortableContext
            items={column.tasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            {column.tasks.map((task) => (
              <div key={task.id} className="flex flex-col gap-1">
                <KanbanCard
                  task={task}
                  compact={false}
                  onEdit={onEditTask}
                  onToggleStatus={onToggleTaskStatus}
                />
                {/* Move-to buttons */}
                <MoveToBar task={task} targets={moveTargets} onMove={onMoveTask} />
              </div>
            ))}
          </SortableContext>
        )}
      </div>
    </div>
  );
}

function MoveToBar({
  task,
  targets,
  onMove,
}: {
  task: DashboardTask;
  targets: WeeklyColumn[];
  onMove: (taskId: string, toColumn: KanbanColumnId) => void;
}) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hover:text-foreground self-end px-2 py-1 text-[11px] transition-colors"
      >
        移動...
      </button>
    );
  }

  return (
    <div className="flex flex-wrap gap-1 px-1 pb-1">
      {targets.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => {
            onMove(task.id, t.id);
            setOpen(false);
          }}
          className={cn(
            "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
            t.isToday
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground hover:bg-muted/80",
          )}
        >
          {t.id === "unassigned" ? "未割当" : t.label.split(" ")[0]}
        </button>
      ))}
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="text-muted-foreground px-2 py-1 text-[11px]"
      >
        ✕
      </button>
    </div>
  );
}

function MobileView({ columns, onMoveTask, onEditTask, onAddTask, onToggleTaskStatus }: Props) {
  // Default to today's column, or first column
  const todayIndex = columns.findIndex((c) => c.isToday);
  const [activeIndex, setActiveIndex] = useState(todayIndex >= 0 ? todayIndex : 0);

  const activeColumn = columns[activeIndex]!;

  const goTo = useCallback(
    (dir: -1 | 1) => {
      setActiveIndex((i) => {
        const next = i + dir;
        if (next < 0 || next >= columns.length) return i;
        return next;
      });
    },
    [columns.length],
  );

  return (
    <DndContext>
      <div className="flex flex-col gap-3">
        {/* Tab bar */}
        <MobileTabBar columns={columns} activeIndex={activeIndex} onSelect={setActiveIndex} />

        {/* Prev / Next navigation */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => goTo(-1)}
            disabled={activeIndex === 0}
            className="text-muted-foreground flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm transition-opacity disabled:opacity-30"
          >
            <PiCaretLeftBold className="size-4" />
            {activeIndex > 0 ? columns[activeIndex - 1]!.label.split(" ")[0] : ""}
          </button>
          <button
            type="button"
            onClick={() => goTo(1)}
            disabled={activeIndex === columns.length - 1}
            className="text-muted-foreground flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm transition-opacity disabled:opacity-30"
          >
            {activeIndex < columns.length - 1 ? columns[activeIndex + 1]!.label.split(" ")[0] : ""}
            <PiCaretRightBold className="size-4" />
          </button>
        </div>

        {/* Active column content */}
        <MobileColumnContent
          column={activeColumn}
          columns={columns}
          onEditTask={onEditTask}
          onAddTask={onAddTask}
          onToggleTaskStatus={onToggleTaskStatus}
          onMoveTask={onMoveTask}
        />
      </div>
    </DndContext>
  );
}

/* ─── Desktop: original 8-column layout ─── */

function DesktopView({ columns, onMoveTask, onEditTask, onAddTask, onToggleTaskStatus }: Props) {
  const [activeTask, setActiveTask] = useState<DashboardTask | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    }),
  );

  const allTasks = columns.flatMap((c) => c.tasks);

  function handleDragStart(event: DragStartEvent) {
    const task = allTasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    const targetColumn = columns.find((c) => c.id === overId);
    if (targetColumn) {
      onMoveTask(taskId, targetColumn.id);
      return;
    }

    const targetColumnByTask = columns.find((c) => c.tasks.some((t) => t.id === overId));
    if (targetColumnByTask) {
      const sourceColumn = columns.find((c) => c.tasks.some((t) => t.id === taskId));
      if (sourceColumn?.id === targetColumnByTask.id) return;
      onMoveTask(taskId, targetColumnByTask.id);
    }
  }

  const isDragging = activeTask !== null;
  const unassignedColumn = columns.find((c) => c.id === "unassigned");
  const dayColumns = columns.filter((c) => c.id !== "unassigned");

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex items-start gap-3">
        {/* 未割当（固定幅） */}
        {unassignedColumn && (
          <div className="w-[200px] flex-shrink-0">
            <KanbanColumn
              id={unassignedColumn.id}
              label={unassignedColumn.label}
              tasks={unassignedColumn.tasks}
              isToday={false}
              isPast={false}
              isDragging={isDragging}
              onEditTask={onEditTask}
              onAddTask={onAddTask}
              onToggleTaskStatus={onToggleTaskStatus}
            />
          </div>
        )}

        {/* 区切り線 */}
        <div className="bg-border w-px flex-shrink-0 self-stretch" />

        {/* Mon〜Sun（均等幅） */}
        <div className="grid min-w-0 flex-1 grid-cols-7 gap-3">
          {dayColumns.map((column) => (
            <KanbanColumn
              key={column.id}
              id={column.id}
              label={column.label}
              tasks={column.tasks}
              isToday={column.isToday}
              isPast={column.isPast}
              isDragging={isDragging}
              fluid
              onEditTask={onEditTask}
              onAddTask={onAddTask}
              onToggleTaskStatus={onToggleTaskStatus}
            />
          ))}
        </div>
      </div>
      <DragOverlay>
        {activeTask && (
          <div className="bg-card w-[180px] rotate-2 rounded-lg border p-3 shadow-lg">
            <div className="flex items-start gap-2">
              <span className="border-muted-foreground/40 mt-0.5 flex size-4 flex-shrink-0 items-center justify-center rounded-full border" />
              <div className="min-w-0 flex-1">
                {activeTask.goal && (
                  <div className="mb-1">
                    <span
                      className="inline-block max-w-full truncate rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
                      style={{ backgroundColor: activeTask.goal.color ?? "#94a3b8" }}
                    >
                      {activeTask.goal.name}
                    </span>
                  </div>
                )}
                <p className="text-foreground text-sm leading-snug font-medium">
                  {activeTask.title}
                </p>
              </div>
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

/* ─── Export: switches between mobile / desktop ─── */

export function WeeklyKanbanBoard(props: Props) {
  return (
    <>
      {/* Mobile */}
      <div className="sm:hidden">
        <MobileView {...props} />
      </div>
      {/* Desktop */}
      <div className="hidden sm:block">
        <DesktopView {...props} />
      </div>
    </>
  );
}
