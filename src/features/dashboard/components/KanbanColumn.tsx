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
  fluid?: boolean;
  onEditTask: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
};

function getColumnStyle(
  id: KanbanColumnId,
  isToday: boolean,
  isPast: boolean,
  isOver: boolean,
  isWeekend: boolean,
) {
  if (isOver) return "border-primary/60 bg-white shadow-lg shadow-primary/10";
  if (id === "today") return "border-primary/30 bg-white shadow-md";
  if (id === "done") return "border-primary/20 bg-white shadow-md";
  if (id === "unassigned") return "border-border/60 bg-muted/30 shadow-sm";
  if (isToday) return "border-primary/40 bg-primary/5 shadow-md ring-2 ring-primary/15";
  if (isPast) return "border-border/50 bg-white/70 opacity-50 shadow-sm";
  if (isWeekend) return "border-border/60 bg-muted/40 shadow-sm";
  return "border-border/60 bg-white shadow-sm";
}

function getHeaderGradient(id: KanbanColumnId) {
  if (id === "today") return "bg-gradient-to-r from-primary to-primary/80";
  if (id === "done") return "bg-gradient-to-r from-primary/60 to-primary/40";
  return "";
}

function TodayPomodoroSummary({ tasks }: { tasks: DashboardTask[] }) {
  let totalPomodoros = 0;
  let unsetCount = 0;

  for (const task of tasks) {
    if (task.estimatedPomodoros != null && task.estimatedPomodoros > 0) {
      totalPomodoros += task.estimatedPomodoros;
    } else {
      unsetCount++;
    }
  }

  if (totalPomodoros === 0 && unsetCount === 0) return null;

  return (
    <span className="rounded-full bg-white/25 px-2 py-0.5 text-[11px] font-bold text-white">
      {totalPomodoros > 0 && <>{totalPomodoros}🍅</>}
      {unsetCount > 0 && (
        <span className="text-white/70">
          {totalPomodoros > 0 ? ` + ${unsetCount}件未設定` : `${unsetCount}件未設定`}
        </span>
      )}
    </span>
  );
}

export function KanbanColumn({
  id,
  label,
  tasks,
  isToday,
  isPast,
  isDragging,
  fluid,
  onEditTask,
  onAddTask,
  onToggleTaskStatus,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const headerGradient = getHeaderGradient(id);
  const hasGradientHeader = id === "today" || id === "done";
  const isWeekend = id === "sat" || id === "sun";

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border transition-all duration-200 ${
        fluid ? "min-w-0" : "min-w-[200px] flex-shrink-0"
      } ${getColumnStyle(id, isToday, isPast, isOver, isWeekend)}`}
    >
      {/* Column header */}
      <div
        className={`flex items-center justify-between px-3 py-2.5 ${
          hasGradientHeader ? `${headerGradient} text-white` : ""
        }`}
      >
        <div className="flex items-center gap-2">
          {id === "today" && (
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="text-white drop-shadow-sm"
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
              className="text-white drop-shadow-sm"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
          )}
          {id === "unassigned" && (
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-muted-foreground"
            >
              <path d="M22 12h-6l-2 3h-4l-2-3H2" />
              <path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z" />
            </svg>
          )}
          <h3
            className={`text-sm font-bold ${
              hasGradientHeader
                ? "text-white drop-shadow-sm"
                : isToday
                  ? "text-primary"
                  : isPast
                    ? "text-muted-foreground"
                    : id === "sun"
                      ? "text-destructive"
                      : id === "sat"
                        ? "text-primary"
                        : "text-foreground"
            }`}
          >
            {label}
          </h3>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
              hasGradientHeader ? "bg-white/25 text-white" : "text-muted-foreground bg-muted"
            }`}
          >
            {tasks.length}
          </span>
          {id === "today" && tasks.length > 0 && <TodayPomodoroSummary tasks={tasks} />}
        </div>
        <button
          type="button"
          onClick={() => onAddTask(id)}
          className={`rounded-md p-0.5 transition-colors ${
            hasGradientHeader
              ? "text-white/70 hover:bg-white/20 hover:text-white"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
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
      <div ref={setNodeRef} className="flex flex-col gap-2 px-2 pt-1 pb-2">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              compact={fluid ?? false}
              onEdit={onEditTask}
              onToggleStatus={onToggleTaskStatus}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div
            className={`flex flex-col items-center justify-center gap-1.5 rounded-lg py-6 text-xs transition-colors ${
              isDragging && isOver
                ? "border-primary/40 bg-primary/10 text-primary border-2 border-dashed"
                : isDragging
                  ? "border-muted-foreground/20 text-muted-foreground/40 border-2 border-dashed"
                  : "border-border/30 text-muted-foreground/50 border border-dashed"
            }`}
          >
            {isDragging ? (
              <>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span>ここにドロップ</span>
              </>
            ) : (
              <>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="opacity-40"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M12 8v8M8 12h8" />
                </svg>
                <span>
                  {id === "today"
                    ? "タスクをドラッグ"
                    : id === "done"
                      ? "完了タスクなし"
                      : id === "unassigned"
                        ? "未割当なし"
                        : "タスクなし"}
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
