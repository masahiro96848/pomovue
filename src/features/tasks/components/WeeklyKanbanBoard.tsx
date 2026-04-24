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

import { KanbanColumn } from "@features/dashboard/components/KanbanColumn";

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

export function WeeklyKanbanBoard({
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
              </div>
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
