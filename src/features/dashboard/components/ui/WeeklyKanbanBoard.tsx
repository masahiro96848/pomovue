"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useCallback, useState } from "react";
import { PiCaretLeftBold, PiCaretRightBold, PiPlusBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { KanbanCard } from "./KanbanCard";
import { KanbanColumn } from "./KanbanColumn";

import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core";
import type { WeeklyColumn } from "../../hooks/useWeeklyKanban";
import type { DashboardTask, KanbanColumnId } from "../../types/dashboard";

type Props = {
  columns: WeeklyColumn[];
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
  onTaskClick: (task: DashboardTask) => void;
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
    <div className="flex gap-1.5 overflow-x-auto">
      {columns.map((col, i) => {
        const isActive = i === activeIndex;
        let shortLabel = col.label;
        if (col.id === "unassigned") shortLabel = "未割当";
        else if (col.id === "done") shortLabel = "完了";
        else if (col.isToday) shortLabel = "今日";
        else {
          const match = col.label.match(/^(.+?)（/);
          if (match) shortLabel = match[1]!;
        }

        return (
          <button
            key={col.id}
            type="button"
            onClick={() => onSelect(i)}
            className={cn(
              "relative flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
              isActive
                ? col.isToday
                  ? "bg-primary text-white"
                  : "bg-foreground text-background"
                : "bg-muted/60 text-muted-foreground",
            )}
          >
            <span>{shortLabel}</span>
            {col.tasks.length > 0 && (
              <span
                className={cn(
                  "min-w-[18px] rounded-full px-1 text-center text-[11px] font-bold",
                  isActive ? "bg-white/20" : "bg-foreground/10",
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
  onTaskClick,
  onAddTask,
  onToggleTaskStatus,
  onMoveTask,
}: {
  column: WeeklyColumn;
  columns: WeeklyColumn[];
  onTaskClick: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
}) {
  const moveTargets = columns.filter((c) => c.id !== column.id);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-between py-2">
        <h3 className="text-base font-bold">
          {column.label}
          <span className="text-muted-foreground ml-2 text-sm font-normal">
            {column.tasks.length}件
          </span>
        </h3>
        {column.id === "unassigned" && (
          <button
            type="button"
            onClick={() => onAddTask(column.id)}
            className="text-primary flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm font-medium"
          >
            <PiPlusBold className="size-4" />
            追加
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2">
        {column.tasks.length === 0 ? (
          <div className="text-muted-foreground/50 flex flex-1 items-center justify-center rounded-xl border border-dashed py-12 text-sm">
            タスクなし
          </div>
        ) : (
          column.tasks.map((task) => (
            <div key={task.id} className="flex flex-col gap-1">
              <KanbanCard
                task={task}
                compact={false}
                sortable={false}
                onEdit={onTaskClick}
                onToggleStatus={onToggleTaskStatus}
              />
              <MoveToBar task={task} targets={moveTargets} onMove={onMoveTask} />
            </div>
          ))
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
      {targets.map((t) => {
        let targetLabel = t.label;
        if (t.id === "unassigned") targetLabel = "未割当";
        else if (t.id === "done") targetLabel = "完了";
        else {
          const match = t.label.match(/^(.+?)（/);
          if (match) targetLabel = match[1]!;
        }
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              onMove(task.id, t.id);
              setOpen(false);
            }}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
              t.isToday
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground hover:bg-muted/80",
            )}
          >
            {targetLabel}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="text-muted-foreground px-2 py-1.5 text-xs"
      >
        ✕
      </button>
    </div>
  );
}

function MobileView({ columns, onMoveTask, onTaskClick, onAddTask, onToggleTaskStatus }: Props) {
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
    <div className="flex flex-col gap-3">
      <MobileTabBar columns={columns} activeIndex={activeIndex} onSelect={setActiveIndex} />

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => goTo(-1)}
          disabled={activeIndex === 0}
          className="text-muted-foreground flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm transition-opacity disabled:opacity-30"
        >
          <PiCaretLeftBold className="size-4" />
          {activeIndex > 0 ? columns[activeIndex - 1]!.label.split("（")[0] : ""}
        </button>
        <button
          type="button"
          onClick={() => goTo(1)}
          disabled={activeIndex === columns.length - 1}
          className="text-muted-foreground flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm transition-opacity disabled:opacity-30"
        >
          {activeIndex < columns.length - 1 ? columns[activeIndex + 1]!.label.split("（")[0] : ""}
          <PiCaretRightBold className="size-4" />
        </button>
      </div>

      <MobileColumnContent
        column={activeColumn}
        columns={columns}
        onTaskClick={onTaskClick}
        onAddTask={onAddTask}
        onToggleTaskStatus={onToggleTaskStatus}
        onMoveTask={onMoveTask}
      />
    </div>
  );
}

/* ─── Desktop: 5-column layout ─── */

function DesktopView({ columns, onMoveTask, onTaskClick, onAddTask, onToggleTaskStatus }: Props) {
  const [activeTask, setActiveTask] = useState<DashboardTask | null>(null);
  const [overColumnId, setOverColumnId] = useState<KanbanColumnId | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  );

  const allTasks = columns.flatMap((c) => c.tasks);

  function resolveColumnId(elementId: string): KanbanColumnId | null {
    const col = columns.find((c) => c.id === elementId);
    if (col) return col.id;
    const colByTask = columns.find((c) => c.tasks.some((t) => t.id === elementId));
    return colByTask?.id ?? null;
  }

  function handleDragStart(event: DragStartEvent) {
    const task = allTasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { over } = event;
    if (!over) {
      setOverColumnId(null);
      return;
    }
    setOverColumnId(resolveColumnId(over.id as string));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    setOverColumnId(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    const targetColId = resolveColumnId(overId);
    if (targetColId) {
      const sourceColumn = columns.find((c) => c.tasks.some((t) => t.id === taskId));
      if (sourceColumn?.id === targetColId) return;
      onMoveTask(taskId, targetColId);
    }
  }

  const isDragging = activeTask !== null;

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-5 gap-3">
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            id={column.id}
            label={column.label}
            tasks={column.tasks}
            isToday={column.isToday}
            isDragging={isDragging}
            isOverColumn={overColumnId === column.id}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
            onToggleTaskStatus={onToggleTaskStatus}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask && (
          <div className="w-[200px] rotate-1 rounded-lg border bg-white px-3 py-2.5 shadow-lg">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border border-slate-300" />
              <div className="min-w-0 flex-1">
                {activeTask.goal && (
                  <div className="mb-1 flex items-center gap-1">
                    <span
                      className="inline-block size-2 rounded-sm"
                      style={{ backgroundColor: activeTask.goal.color ?? "#94a3b8" }}
                    />
                    <span className="truncate text-[11px] text-slate-500">
                      {activeTask.goal.name}
                    </span>
                  </div>
                )}
                <p className="text-foreground text-[13px] leading-snug">{activeTask.title}</p>
              </div>
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

/* ─── Export ─── */

export function WeeklyKanbanBoard(props: Props) {
  return (
    <>
      <div className="sm:hidden">
        <MobileView {...props} />
      </div>
      <div className="hidden sm:block">
        <DesktopView {...props} />
      </div>
    </>
  );
}
