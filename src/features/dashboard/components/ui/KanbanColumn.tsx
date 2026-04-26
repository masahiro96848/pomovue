"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { PiPlusBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { KanbanCard } from "./KanbanCard";

import type { DashboardTask, KanbanColumnId } from "../../types/dashboard";

type Props = {
  id: KanbanColumnId;
  label: string;
  tasks: DashboardTask[];
  isToday: boolean;
  isDragging: boolean;
  onTaskClick: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
};

export function KanbanColumn({
  id,
  label,
  tasks,
  isToday,
  isDragging,
  onTaskClick,
  onAddTask,
  onToggleTaskStatus,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      className={cn(
        "flex min-h-[200px] flex-col rounded-lg border transition-colors",
        isOver
          ? "border-primary/50 bg-primary/5"
          : isToday
            ? "border-primary/30 bg-primary/[0.02]"
            : id === "done"
              ? "border-border/40 bg-muted/20"
              : "border-border/40 bg-transparent",
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <h3
            className={cn(
              "text-sm font-semibold",
              isToday
                ? "text-primary"
                : id === "done"
                  ? "text-muted-foreground"
                  : "text-foreground",
            )}
          >
            {label}
          </h3>
          <span className="text-muted-foreground bg-muted rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums">
            {tasks.length}
          </span>
        </div>
        {id === "unassigned" && (
          <button
            type="button"
            onClick={() => onAddTask(id)}
            className="text-muted-foreground hover:text-foreground hover:bg-muted rounded p-1 transition-colors"
            aria-label={`${label}にタスクを追加`}
          >
            <PiPlusBold className="size-3.5" />
          </button>
        )}
      </div>

      {/* Task list */}
      <div ref={setNodeRef} className="flex flex-1 flex-col gap-1.5 px-2 pb-2">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              compact={id === "done"}
              onEdit={onTaskClick}
              onToggleStatus={onToggleTaskStatus}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div
            className={cn(
              "flex flex-1 items-center justify-center rounded-md border border-dashed py-8 text-xs",
              isDragging && isOver
                ? "border-primary/40 bg-primary/5 text-primary"
                : isDragging
                  ? "border-border/30 text-muted-foreground/30"
                  : "text-muted-foreground/40 border-transparent",
            )}
          >
            {isDragging
              ? "ここにドロップ"
              : id === "unassigned"
                ? "未割当のタスクなし"
                : id === "done"
                  ? "完了タスクなし"
                  : "タスクなし"}
          </div>
        )}
      </div>
    </div>
  );
}
