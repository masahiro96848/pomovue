"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";

import { KanbanCard } from "./KanbanCard";

import type { DashboardTask, KanbanColumnId } from "../types";

type Props = {
  id: KanbanColumnId;
  label: string;
  tasks: DashboardTask[];
  isToday: boolean;
  isPast: boolean;
  isDragging: boolean;
  onEditTask: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
};

export function KanbanColumn({
  id,
  label,
  tasks,
  isToday,
  isPast,
  isDragging,
  onEditTask,
  onAddTask,
  onToggleTaskStatus,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      className={`flex min-w-[200px] flex-shrink-0 flex-col rounded-xl border transition-colors ${
        isOver
          ? "border-primary/50 bg-primary/5"
          : isToday
            ? "border-primary/30 bg-primary/5"
            : isPast
              ? "bg-muted/20 border-transparent opacity-60"
              : "bg-muted/30 border-transparent"
      }`}
    >
      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="flex items-center gap-2">
          {id === "today" && (
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="text-amber-500"
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          )}
          {id === "done" && (
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-emerald-500"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
          )}
          <h3
            className={`text-sm font-semibold ${isToday ? "text-primary" : isPast ? "text-muted-foreground" : "text-foreground"}`}
          >
            {label}
          </h3>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              id === "today"
                ? "bg-primary/10 text-primary"
                : id === "done"
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "text-muted-foreground bg-muted"
            }`}
          >
            {tasks.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onAddTask(id)}
          className="text-muted-foreground hover:text-foreground hover:bg-muted rounded-md p-0.5 transition-colors"
          aria-label={`${label}にタスクを追加`}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <line x1="8" y1="3" x2="8" y2="13" />
            <line x1="3" y1="8" x2="13" y2="8" />
          </svg>
        </button>
      </div>
      <div ref={setNodeRef} className="flex flex-col gap-2 px-2 pb-2">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              onEdit={onEditTask}
              onToggleStatus={onToggleTaskStatus}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div
            className={`flex items-center justify-center rounded-lg py-8 text-xs transition-colors ${
              isDragging && isOver
                ? "border-primary/40 bg-primary/5 text-primary border-2 border-dashed"
                : isDragging
                  ? "border-muted-foreground/20 text-muted-foreground/40 border-2 border-dashed"
                  : "text-muted-foreground/50"
            }`}
          >
            {isDragging
              ? "ここにドロップ"
              : id === "today"
                ? "タスクをドラッグして今日の予定を作りましょう"
                : id === "done"
                  ? "完了したタスクがここに表示されます"
                  : "タスクなし"}
          </div>
        )}
      </div>
    </div>
  );
}
