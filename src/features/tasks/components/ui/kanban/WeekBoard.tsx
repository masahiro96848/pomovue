"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { PiPlusBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { KanbanCard } from "./KanbanCard";
import { KanbanColumn } from "./KanbanColumn";

import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core";
import type { WeekColumn } from "../../../hooks/useWeekKanban";
import type { KanbanColumnId, KanbanTask } from "../../../types/kanban";

type Props = {
  columns: WeekColumn[];
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
  onTaskClick: (task: KanbanTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
};

// ── Desktop ──

const WeekDesktopView = ({ columns, onMoveTask, onTaskClick, onAddTask }: Props) => {
  const [activeTask, setActiveTask] = useState<KanbanTask | null>(null);
  const [overColumnId, setOverColumnId] = useState<KanbanColumnId | null>(null);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const checkScroll = useCallback((): void => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [checkScroll]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  );

  const allTasks = columns.flatMap((c) => c.tasks);

  const resolveColumnId = (elementId: string): KanbanColumnId | null => {
    const col = columns.find((c) => c.id === elementId);
    if (col) return col.id;
    const colByTask = columns.find((c) => c.tasks.some((t) => t.id === elementId));
    return colByTask?.id ?? null;
  };

  const handleDragStart = (event: DragStartEvent) => {
    const task = allTasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;
    if (!over) {
      setOverColumnId(null);
      return;
    }
    setOverColumnId(resolveColumnId(over.id as string));
  };

  const handleDragEnd = (event: DragEndEvent) => {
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
  };

  const isDragging = activeTask !== null;

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div
        ref={scrollRef}
        className="overflow-x-auto"
        onScroll={checkScroll}
        style={
          canScrollRight
            ? {
                maskImage: "linear-gradient(to right, black calc(100% - 32px), transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to right, black calc(100% - 32px), transparent 100%)",
              }
            : undefined
        }
      >
        <div className="flex gap-3">
          {columns.map((column) => (
            <div key={column.id} className="min-w-[260px] flex-1">
              <KanbanColumn
                id={column.id}
                label={column.label}
                tasks={column.tasks}
                isToday={column.isToday}
                isDragging={isDragging}
                isOverColumn={overColumnId === column.id}
                onTaskClick={onTaskClick}
                onAddTask={onAddTask}
              />
            </div>
          ))}
        </div>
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
                    <span className="truncate text-xs text-slate-500">{activeTask.goal.name}</span>
                  </div>
                )}
                <p className="text-foreground text-sm leading-snug">{activeTask.title}</p>
              </div>
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
};

// ── Mobile ──

const SWIPE_THRESHOLD = 50;

const WeekMobileView = ({ columns, onTaskClick, onAddTask }: Props) => {
  const todayIndex = columns.findIndex((c) => c.isToday);
  const [activeIndex, setActiveIndex] = useState<number>(todayIndex >= 0 ? todayIndex : 0);
  const touchStartX = useRef<number>(0);
  const touchDeltaX = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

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

  const handleSwipeStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartX.current = touch.clientX;
    touchDeltaX.current = 0;
  }, []);

  const handleSwipeMove = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchDeltaX.current = touch.clientX - touchStartX.current;
  }, []);

  const handleSwipeEnd = useCallback(() => {
    if (touchDeltaX.current < -SWIPE_THRESHOLD) {
      goTo(1);
    } else if (touchDeltaX.current > SWIPE_THRESHOLD) {
      goTo(-1);
    }
    touchDeltaX.current = 0;
  }, [goTo]);

  const activeColumn = columns[activeIndex];
  if (!activeColumn) return null;

  return (
    <div ref={containerRef} className="flex flex-col gap-3">
      <div className="flex gap-1.5 overflow-x-auto">
        {columns.map((col, i) => {
          const isActive = i === activeIndex;
          const shortLabel = col.label;

          return (
            <button
              key={col.id}
              type="button"
              onClick={() => {
                setActiveIndex(i);
                containerRef.current?.scrollIntoView({ block: "nearest" });
              }}
              className={cn(
                "relative flex min-h-[44px] min-w-[72px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-7 py-2 text-sm font-semibold transition-colors",
                isActive
                  ? col.isToday
                    ? "bg-primary text-white"
                    : "bg-foreground text-background"
                  : col.isToday
                    ? "bg-primary/10 text-primary"
                    : "bg-muted/60 text-muted-foreground",
              )}
            >
              <span>{shortLabel}</span>
              {col.tasks.length > 0 && (
                <span
                  className={cn(
                    "min-w-[18px] rounded-full px-1 text-center text-xs font-bold",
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

      <div
        onTouchStart={handleSwipeStart}
        onTouchMove={handleSwipeMove}
        onTouchEnd={handleSwipeEnd}
      >
        <div className="flex flex-1 flex-col">
          <div className="flex items-center justify-between py-2">
            <h3 className="text-base font-bold">
              {activeColumn.label}
              <span className="text-muted-foreground ml-2 text-sm font-normal">
                {activeColumn.tasks.length}件
              </span>
            </h3>
            <button
              type="button"
              onClick={() => onAddTask(activeColumn.id)}
              className="text-primary flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm font-medium"
            >
              <PiPlusBold className="size-4" />
              追加
            </button>
          </div>

          <div className="flex flex-1 flex-col gap-2">
            {activeColumn.tasks.length === 0 ? (
              <div className="text-muted-foreground/50 flex flex-1 items-center justify-center rounded-xl border border-dashed py-12 text-sm">
                タスクなし
              </div>
            ) : (
              activeColumn.tasks.map((task) => (
                <KanbanCard
                  key={task.id}
                  task={task}
                  compact={false}
                  sortable={false}
                  onEdit={onTaskClick}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Export ──

export const WeekBoard = (props: Props) => {
  return (
    <>
      <div className="sm:hidden">
        <WeekMobileView {...props} />
      </div>
      <div className="hidden sm:block">
        <WeekDesktopView {...props} />
      </div>
    </>
  );
};
