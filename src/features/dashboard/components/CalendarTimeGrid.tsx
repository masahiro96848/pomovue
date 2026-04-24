"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useState } from "react";

import { CalendarTimeBlock } from "./CalendarTimeBlock";
import { END_HOUR, HOUR_HEIGHT, START_HOUR } from "../hooks/useCalendarGrid";

import type { CalendarBlockStyle } from "../hooks/useCalendarGrid";
import type { DashboardTask } from "../types";

type Props = {
  tasks: DashboardTask[];
  dateOnlyTasks: DashboardTask[];
  weekDates: Record<string, string>;
  getBlockStyle: (task: DashboardTask) => CalendarBlockStyle | null;
  onEditTask: (task: DashboardTask) => void;
};

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const DAY_LABELS: Record<string, string> = {
  mon: "月",
  tue: "火",
  wed: "水",
  thu: "木",
  fri: "金",
  sat: "土",
  sun: "日",
};

const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
const SLOT_HEIGHT = HOUR_HEIGHT / 2; // 30-minute slots
const TOTAL_HEIGHT = (END_HOUR - START_HOUR) * HOUR_HEIGHT;

function formatHeaderDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function isTodayDate(dateStr: string): boolean {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, "0");
  const d = String(today.getDate()).padStart(2, "0");
  return dateStr === `${y}-${m}-${d}`;
}

function CurrentTimeLine() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const hours = now.getHours();
  const minutes = now.getMinutes();

  if (hours < START_HOUR || hours >= END_HOUR) return null;

  const totalMinutes = (hours - START_HOUR) * 60 + minutes;
  const top = (totalMinutes / 60) * HOUR_HEIGHT;

  return (
    <div className="pointer-events-none absolute right-0 left-0 z-20" style={{ top: `${top}px` }}>
      <div className="relative flex items-center">
        <div className="size-3 rounded-full bg-red-500 shadow-md ring-2 shadow-red-500/40 ring-red-400/30" />
        <div className="h-[2px] flex-1 bg-gradient-to-r from-red-500 to-red-400/50" />
      </div>
    </div>
  );
}

function TimeSlotDropZone({ dayKey, slotIndex }: { dayKey: string; slotIndex: number }) {
  const yOffset = slotIndex * SLOT_HEIGHT;
  const { setNodeRef, isOver } = useDroppable({
    id: `slot:${dayKey}:${yOffset}`,
  });

  return (
    <div
      ref={setNodeRef}
      className={`absolute right-0 left-0 transition-colors ${isOver ? "bg-primary/10" : ""}`}
      style={{
        top: `${yOffset}px`,
        height: `${SLOT_HEIGHT}px`,
      }}
    />
  );
}

function DateOnlyChip({
  task,
  onClick,
}: {
  task: DashboardTask;
  onClick: (task: DashboardTask) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="border-primary/30 rounded border-2 border-dashed px-1.5 py-0.5 opacity-30"
      >
        <span className="text-[10px] opacity-0">{task.title}</span>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onClick(task)}
      className="bg-card hover:bg-muted/50 border-border flex cursor-grab items-center gap-1 rounded border px-1.5 py-0.5 transition-colors active:cursor-grabbing"
    >
      {task.goal && (
        <span
          className="inline-block size-1.5 flex-shrink-0 rounded-full"
          style={{ backgroundColor: task.goal.color ?? "#94a3b8" }}
        />
      )}
      <span className="text-foreground max-w-[80px] truncate text-[10px] font-medium">
        {task.title}
      </span>
    </div>
  );
}

export function CalendarTimeGrid({
  tasks,
  dateOnlyTasks,
  weekDates,
  getBlockStyle,
  onEditTask,
}: Props) {
  const tasksByDate = new Map<string, DashboardTask[]>();
  for (const task of tasks) {
    const date = task.scheduledDate?.slice(0, 10);
    if (!date) continue;
    const list = tasksByDate.get(date) ?? [];
    list.push(task);
    tasksByDate.set(date, list);
  }

  const dateOnlyByDate = new Map<string, DashboardTask[]>();
  for (const task of dateOnlyTasks) {
    const date = task.scheduledDate?.slice(0, 10);
    if (!date) continue;
    const list = dateOnlyByDate.get(date) ?? [];
    list.push(task);
    dateOnlyByDate.set(date, list);
  }

  const hasDateOnlyTasks = dateOnlyTasks.length > 0;

  const totalSlots = (END_HOUR - START_HOUR) * 2; // 30-minute slots

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-auto">
      {/* Header */}
      <div className="border-border/50 sticky top-0 z-10 flex border-b bg-white">
        {/* Time gutter */}
        <div className="w-14 flex-shrink-0" />
        {/* Day columns */}
        {DAY_KEYS.map((key) => {
          const dateStr = weekDates[key];
          const today = dateStr ? isTodayDate(dateStr) : false;
          return (
            <div
              key={key}
              className={`border-border/50 flex-1 border-l py-2.5 text-center ${
                today ? "from-primary/10 to-primary/5 bg-gradient-to-b" : ""
              }`}
            >
              <span
                className={`text-xs ${today ? "text-primary font-semibold" : "text-muted-foreground"}`}
              >
                {DAY_LABELS[key]}
              </span>
              {today ? (
                <span className="bg-primary shadow-primary/30 ml-1.5 inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
                  {dateStr ? formatHeaderDate(dateStr) : ""}
                </span>
              ) : (
                <span className="text-foreground ml-1 text-xs font-medium">
                  {dateStr ? formatHeaderDate(dateStr) : ""}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* 時間未定エリア */}
      {hasDateOnlyTasks && (
        <div className="border-border flex border-b">
          <div className="text-muted-foreground flex w-14 flex-shrink-0 items-start justify-end pt-1.5 pr-2 text-[10px]">
            時間未定
          </div>
          {DAY_KEYS.map((key) => {
            const dateStr = weekDates[key];
            const dayDateOnly = dateStr ? (dateOnlyByDate.get(dateStr) ?? []) : [];
            return (
              <div
                key={key}
                className="border-border flex min-h-[32px] flex-1 flex-wrap gap-1 border-l p-1"
              >
                {dayDateOnly.map((task) => (
                  <DateOnlyChip key={task.id} task={task} onClick={onEditTask} />
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Time grid body */}
      <div className="relative flex" style={{ height: `${TOTAL_HEIGHT}px` }}>
        {/* Time labels */}
        <div className="relative w-14 flex-shrink-0">
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="absolute right-2 -translate-y-1/2"
              style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px` }}
            >
              <span className="text-muted-foreground text-xs">{`${hour}:00`}</span>
            </div>
          ))}
        </div>

        {/* Day columns with grid lines and drop zones */}
        {DAY_KEYS.map((key) => {
          const dateStr = weekDates[key];
          const today = dateStr ? isTodayDate(dateStr) : false;
          const dayTasks = dateStr ? (tasksByDate.get(dateStr) ?? []) : [];

          return (
            <div
              key={key}
              className={`border-border/50 relative flex-1 border-l ${today ? "bg-orange-50/40" : "bg-white"}`}
            >
              {/* Hour grid lines */}
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="border-border/50 absolute right-0 left-0 border-t"
                  style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px` }}
                />
              ))}
              {/* Half-hour grid lines */}
              {HOURS.map((hour) => (
                <div
                  key={`${hour}-half`}
                  className="border-border/25 absolute right-0 left-0 border-t border-dashed"
                  style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT + HOUR_HEIGHT / 2}px` }}
                />
              ))}
              {/* Drop zones (30-minute slots) */}
              {Array.from({ length: totalSlots }, (_, i) => (
                <TimeSlotDropZone key={i} dayKey={key} slotIndex={i} />
              ))}
              {/* Task blocks */}
              {dayTasks.map((task) => {
                const blockStyle = getBlockStyle(task);
                if (!blockStyle) return null;
                return (
                  <CalendarTimeBlock
                    key={task.id}
                    task={task}
                    style={blockStyle}
                    onClick={onEditTask}
                  />
                );
              })}
              {/* Current time line (only on today's column) */}
              {today && <CurrentTimeLine />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
