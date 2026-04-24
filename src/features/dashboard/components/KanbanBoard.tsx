"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useState } from "react";

import { KanbanColumn } from "./KanbanColumn";

import type { KanbanColumn as KanbanColumnData } from "../hooks/useKanbanColumns";
import type { DashboardTask, KanbanColumnId } from "../types";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";

type Props = {
  columns: KanbanColumnData[];
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
  onEditTask: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
};

export function KanbanBoard({
  columns,
  onMoveTask,
  onEditTask,
  onAddTask,
  onToggleTaskStatus,
}: Props) {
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

  const pinnedColumns = columns.filter((c) => c.id === "today" || c.id === "done");
  const scrollableColumns = columns.filter((c) => c.id !== "today" && c.id !== "done");
  const isDragging = activeTask !== null;

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex items-start gap-3">
        {/* 固定エリア: 今日・完了 */}
        <div className="flex flex-shrink-0 items-start gap-3">
          {pinnedColumns.map((column) => (
            <KanbanColumn
              key={column.id}
              id={column.id}
              label={column.label}
              tasks={column.tasks}
              isToday={column.isToday}
              isPast={column.isPast}
              isDragging={isDragging}
              onEditTask={onEditTask}
              onAddTask={onAddTask}
              onToggleTaskStatus={onToggleTaskStatus}
            />
          ))}
        </div>

        {/* 区切り線 */}
        <div className="bg-border w-px flex-shrink-0 self-stretch" />

        {/* スクロールエリア: 月〜日・来週 */}
        <div className="flex min-w-0 flex-1 items-start gap-3 overflow-x-auto pb-4">
          {scrollableColumns.map((column) => (
            <KanbanColumn
              key={column.id}
              id={column.id}
              label={column.label}
              tasks={column.tasks}
              isToday={column.isToday}
              isPast={column.isPast}
              isDragging={isDragging}
              onEditTask={onEditTask}
              onAddTask={onAddTask}
              onToggleTaskStatus={onToggleTaskStatus}
            />
          ))}
        </div>
      </div>
      <DragOverlay>
        {activeTask && (
          <div className="bg-card w-[200px] rotate-2 rounded-lg border p-3 shadow-lg">
            <div className="flex items-start gap-2">
              <span className="border-muted-foreground/40 mt-0.5 flex size-4 flex-shrink-0 items-center justify-center rounded-full border" />
              <div className="min-w-0 flex-1">
                {activeTask.goal && (
                  <div className="mb-1 flex items-center gap-1.5">
                    <span
                      className="inline-block size-2 flex-shrink-0 rounded-full"
                      style={{ backgroundColor: activeTask.goal.color ?? "#94a3b8" }}
                    />
                    <span className="text-muted-foreground truncate text-xs">
                      {activeTask.goal.name}
                    </span>
                  </div>
                )}
                <p className="text-foreground text-sm leading-snug font-medium">
                  {activeTask.title}
                </p>
                {activeTask.priority && (
                  <span
                    className={`mt-1.5 inline-block rounded px-1.5 py-0.5 text-xs font-medium ${
                      activeTask.priority === "high"
                        ? "bg-destructive/10 text-destructive"
                        : activeTask.priority === "medium"
                          ? "bg-amber-500/10 text-amber-600"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {activeTask.priority === "high"
                      ? "高"
                      : activeTask.priority === "medium"
                        ? "中"
                        : "低"}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
