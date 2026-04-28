"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { PiPlusBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { COLUMN_ID } from "../../../constants";
import { KanbanCard } from "./KanbanCard";

import type { DashboardTask, KanbanColumnId } from "../../../types/dashboard";

type Props = {
  id: KanbanColumnId;
  label: string;
  tasks: DashboardTask[];
  isToday: boolean;
  isDragging: boolean;
  isOverColumn: boolean;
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
  isOverColumn,
  onTaskClick,
  onAddTask,
  onToggleTaskStatus,
}: Props) {
  const { setNodeRef } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-[200px] flex-col rounded-lg border-2 transition-all duration-200",
        isOverColumn
          ? "border-primary bg-primary/10 shadow-primary/10 scale-[1.02] shadow-lg"
          : isDragging
            ? "border-primary/30 bg-primary/[0.02] border-dashed"
            : isToday
              ? "border-primary/30 bg-primary/[0.02]"
              : id === COLUMN_ID.DONE
                ? "border-border/40 bg-muted/20"
                : "border-border/40 bg-transparent",
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <h3
            className={cn(
              "text-sm font-semibold transition-colors",
              isOverColumn
                ? "text-primary"
                : isToday
                  ? "text-primary"
                  : id === COLUMN_ID.DONE
                    ? "text-muted-foreground"
                    : "text-foreground",
            )}
          >
            {label}
          </h3>
          <span
            className={cn(
              "rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums transition-colors",
              isOverColumn ? "bg-primary/20 text-primary" : "text-muted-foreground bg-muted",
            )}
          >
            {tasks.length}
          </span>
        </div>
        {id === COLUMN_ID.UNASSIGNED && (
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
      <div className="flex flex-1 flex-col gap-1.5 px-2 pb-2">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              compact={id === COLUMN_ID.DONE}
              onEdit={onTaskClick}
              onToggleStatus={onToggleTaskStatus}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 ? (
          <div
            className={cn(
              "flex flex-1 items-center justify-center rounded-md border border-dashed py-8 text-xs transition-all",
              isDragging && isOverColumn
                ? "border-primary bg-primary/10 text-primary font-semibold"
                : isDragging
                  ? "border-primary/30 text-primary/40"
                  : "text-muted-foreground/40 border-transparent",
            )}
          >
            {isDragging
              ? "ここにドロップ"
              : id === COLUMN_ID.UNASSIGNED
                ? "未割当のタスクなし"
                : id === COLUMN_ID.DONE
                  ? "完了タスクなし"
                  : "タスクなし"}
          </div>
        ) : (
          isDragging && (
            <div
              className={cn(
                "flex items-center justify-center rounded-md border border-dashed py-2 text-xs transition-all",
                isOverColumn
                  ? "border-primary bg-primary/10 text-primary font-semibold"
                  : "border-primary/30 text-primary/40",
              )}
            >
              ここにドロップ
            </div>
          )
        )}
      </div>
    </div>
  );
}
