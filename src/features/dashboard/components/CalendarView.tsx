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

import { CalendarSidebar } from "./CalendarSidebar";
import { CalendarTimeGrid } from "./CalendarTimeGrid";
import { snapToSlot } from "../hooks/useCalendarDragDrop";
import { useCalendarGrid } from "../hooks/useCalendarGrid";

import type { DashboardTask } from "../types";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";

type Props = {
  tasks: DashboardTask[];
  weekDates: Record<string, string>;
  onEditTask: (task: DashboardTask) => void;
  onScheduleTask: (taskId: string, date: string, hour: number, minutes: number) => void;
  onUnscheduleTask: (taskId: string) => void;
};

export function CalendarView({
  tasks,
  weekDates,
  onEditTask,
  onScheduleTask,
  onUnscheduleTask,
}: Props) {
  const { scheduledTasks, dateOnlyTasks, unscheduledTasks, getBlockStyle } = useCalendarGrid(tasks);
  const [activeTask, setActiveTask] = useState<DashboardTask | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayTasks = unscheduledTasks.filter(
    (t) => t.addedToTodayAt && t.addedToTodayAt.slice(0, 10) === todayStr,
  );
  const remainingUnscheduled = unscheduledTasks.filter(
    (t) => !t.addedToTodayAt || t.addedToTodayAt.slice(0, 10) !== todayStr,
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    }),
  );

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    // Drop on sidebar → unschedule
    if (overId === "calendar-sidebar") {
      onUnscheduleTask(taskId);
      return;
    }

    // Drop on time grid slot: id format = "slot:{day}:{yOffset}"
    if (overId.startsWith("slot:")) {
      const parts = overId.split(":");
      const dayKey = parts[1]!;
      const yOffset = parseFloat(parts[2]!);
      const dateStr = weekDates[dayKey];
      if (!dateStr) return;

      const { hour, minutes } = snapToSlot(yOffset);
      onScheduleTask(taskId, dateStr, hour, minutes);
    }
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="border-border flex h-[calc(100vh-12rem)] overflow-hidden rounded-lg border">
        <CalendarSidebar
          todayTasks={todayTasks}
          unscheduledTasks={remainingUnscheduled}
          onEditTask={onEditTask}
        />
        <CalendarTimeGrid
          tasks={scheduledTasks}
          dateOnlyTasks={dateOnlyTasks}
          weekDates={weekDates}
          getBlockStyle={getBlockStyle}
          onEditTask={onEditTask}
        />
      </div>
      <DragOverlay>
        {activeTask && (
          <div
            className="bg-card w-48 rotate-2 rounded-md border px-2 py-1.5 shadow-lg"
            style={{
              borderLeftWidth: "3px",
              borderLeftColor: activeTask.goal?.color ?? "#94a3b8",
            }}
          >
            <p className="text-foreground truncate text-xs font-medium">{activeTask.title}</p>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
