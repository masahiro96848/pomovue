"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";

import type { DashboardTask } from "../types";

type Props = {
  todayTasks: DashboardTask[];
  unscheduledTasks: DashboardTask[];
  onEditTask: (task: DashboardTask) => void;
};

function SidebarTaskCard({
  task,
  onEdit,
}: {
  task: DashboardTask;
  onEdit: (task: DashboardTask) => void;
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
        className="border-primary/30 rounded-md border-2 border-dashed p-2 opacity-30"
      >
        <span className="text-xs opacity-0">{task.title}</span>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onEdit(task)}
      className="bg-card hover:bg-muted/50 border-border cursor-grab rounded-md border p-2 text-left transition-colors active:cursor-grabbing"
    >
      <div className="flex flex-col gap-1">
        {task.goal && (
          <span
            className="inline-block max-w-full truncate rounded px-1 py-0.5 text-[10px] font-semibold text-white"
            style={{ backgroundColor: task.goal.color ?? "#94a3b8" }}
          >
            {task.goal.name}
          </span>
        )}
        <span className="text-foreground truncate text-xs font-medium">{task.title}</span>
      </div>
      {task.priority && (
        <span
          className={`mt-1 inline-block rounded px-1 py-0.5 text-[10px] font-medium ${
            task.priority === "high"
              ? "bg-destructive/10 text-destructive"
              : task.priority === "medium"
                ? "bg-primary/15 text-primary"
                : "bg-muted text-muted-foreground"
          }`}
        >
          {task.priority === "high" ? "高" : task.priority === "medium" ? "中" : "低"}
        </span>
      )}
    </div>
  );
}

export function CalendarSidebar({ todayTasks, unscheduledTasks, onEditTask }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: "calendar-sidebar" });

  return (
    <div
      ref={setNodeRef}
      className={`border-border/50 flex w-64 flex-shrink-0 flex-col border-r bg-white transition-colors ${
        isOver ? "bg-primary/5" : ""
      }`}
    >
      {/* 今日のタスク セクション */}
      {todayTasks.length > 0 && (
        <>
          <div className="border-border/50 from-primary/10 to-primary/5 border-b bg-gradient-to-r px-3 py-3">
            <div className="flex items-center gap-2">
              <div className="from-primary to-primary/80 shadow-primary/30 flex size-6 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="text-white"
                >
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              </div>
              <div>
                <h3 className="text-foreground text-sm font-bold">今日のタスク</h3>
                <p className="text-muted-foreground text-xs font-medium">{todayTasks.length} 件</p>
              </div>
            </div>
          </div>
          <div className="border-border/50 overflow-y-auto border-b p-2">
            <div className="flex flex-col gap-1.5">
              {todayTasks.map((task) => (
                <SidebarTaskCard key={task.id} task={task} onEdit={onEditTask} />
              ))}
            </div>
          </div>
        </>
      )}

      {/* 未スケジュール セクション */}
      <div className="border-border/50 border-b px-3 py-3">
        <div className="flex items-center gap-2">
          <div className="bg-muted flex size-6 items-center justify-center rounded-lg">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-muted-foreground"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          </div>
          <div>
            <h3 className="text-foreground text-sm font-bold">未スケジュール</h3>
            <p className="text-muted-foreground text-xs font-medium">
              {unscheduledTasks.length} 件
            </p>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {unscheduledTasks.length === 0 ? (
          <p className="text-muted-foreground p-2 text-center text-xs">
            {isOver ? "ここにドロップしてスケジュール解除" : "すべてのタスクがスケジュール済みです"}
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {unscheduledTasks.map((task) => (
              <SidebarTaskCard key={task.id} task={task} onEdit={onEditTask} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
