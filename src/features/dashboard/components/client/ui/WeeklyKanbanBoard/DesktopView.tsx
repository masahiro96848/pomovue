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

import { KanbanColumn } from "../KanbanColumn";

import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core";
import type { WeeklyColumn } from "../../../../hooks/useWeeklyKanban";
import type { DashboardTask, KanbanColumnId } from "../../../../types/dashboard";

type Props = {
  columns: WeeklyColumn[];
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
  onTaskClick: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
};

export function DesktopView({
  columns,
  onMoveTask,
  onTaskClick,
  onAddTask,
  onToggleTaskStatus,
}: Props) {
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
