"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";

import { PomodoroStartButton } from "@features/timer/components/PomodoroStartButton";

import { DEFAULT_GOAL_COLOR, DROP_ID, TASK_STATUS, isSunday } from "../constants";

import type { DashboardTask } from "../types";

type FutureDay = {
  dateStr: string;
  label: string;
  dayLabel: string;
  isWeekend?: boolean;
};

type Props = {
  todayTasks: DashboardTask[];
  doneTasks: DashboardTask[];
  futureDays: FutureDay[];
  futureTasksByDate: Map<string, DashboardTask[]>;
  onEditTask: (task: DashboardTask) => void;
  onToggleStatus: (taskId: string) => void;
  onAddTask: () => void;
};

function TaskCard({
  task,
  onEdit,
  onToggleStatus,
}: {
  task: DashboardTask;
  onEdit: (task: DashboardTask) => void;
  onToggleStatus: (taskId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
  };

  const isDone = task.status === TASK_STATUS.DONE;
  const goalColor = task.goal?.color ?? DEFAULT_GOAL_COLOR;
  const hasGoal = !!task.goal;

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="border-primary/30 rounded-lg border-2 border-dashed p-2 opacity-30"
      >
        <span className="text-xs opacity-0">{task.title}</span>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        borderLeftWidth: hasGoal ? "3px" : undefined,
        borderLeftColor: hasGoal ? goalColor : undefined,
        borderLeftStyle: !hasGoal ? "dashed" : undefined,
      }}
      {...attributes}
      {...listeners}
      onClick={() => onEdit(task)}
      className={`cursor-grab rounded-lg border p-2 transition-all duration-200 active:cursor-grabbing ${
        !hasGoal ? "border-l-border/50 border-l-2" : ""
      } ${
        isDone
          ? "from-primary/10 to-primary/5 bg-gradient-to-r shadow-sm"
          : "bg-card shadow-sm hover:-translate-y-0.5 hover:shadow-md"
      }`}
    >
      <div className="flex items-start gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(task.id);
          }}
          className={`mt-0.5 flex size-4 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all ${
            isDone
              ? "border-primary bg-primary shadow-primary/30 text-white shadow-sm"
              : "border-muted-foreground/30 hover:border-primary hover:bg-primary/10"
          }`}
          aria-label={isDone ? "未完了に戻す" : "完了にする"}
        >
          {isDone && (
            <motion.svg
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1] }}
              transition={{ duration: 0.3 }}
              width="8"
              height="8"
              viewBox="0 0 10 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2 5.5L4 7.5L8 3" />
            </motion.svg>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p
            className={`text-xs leading-snug font-semibold ${
              isDone ? "text-muted-foreground line-through" : "text-foreground"
            }`}
          >
            {task.title}
          </p>
          <div className="mt-1 flex items-center gap-1">
            {task.goal && (
              <span
                className="max-w-[70px] truncate rounded px-1 py-0.5 text-[9px] font-semibold text-white"
                style={{ backgroundColor: task.goal.color ?? "#94a3b8" }}
              >
                {task.goal.name}
              </span>
            )}
            <span className="flex-1" />
            {(task.pomodoroCount > 0 || task.estimatedPomodoros) && (
              <span className="bg-primary/10 text-primary flex items-center gap-0.5 rounded-md px-1 py-0.5 text-[10px] font-bold">
                <span>&#x1F345;</span>
                {task.estimatedPomodoros
                  ? `${task.pomodoroCount}/${task.estimatedPomodoros}`
                  : task.pomodoroCount}
              </span>
            )}
            {!isDone && (
              <PomodoroStartButton
                task={{
                  id: task.id,
                  title: task.title,
                  goalId: task.goalId,
                  goalColor: task.goal?.color ?? null,
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ColumnHeader({
  label,
  count,
  variant,
  onAdd,
}: {
  label: string;
  count: number;
  variant: "today" | "done" | "day";
  onAdd?: () => void;
}) {
  return (
    <div
      className={`flex items-center justify-between px-3 py-2.5 ${
        variant === "today"
          ? "from-primary to-primary/80 bg-gradient-to-r text-white"
          : variant === "done"
            ? "from-primary/60 to-primary/40 bg-gradient-to-r text-white"
            : ""
      }`}
    >
      <div className="flex items-center gap-2">
        {variant === "today" && (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="drop-shadow-sm"
          >
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        )}
        {variant === "done" && (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="drop-shadow-sm"
          >
            <path d="M20 6L9 17l-5-5" />
          </svg>
        )}
        <h3
          className={`text-sm font-bold ${
            variant === "today" || variant === "done"
              ? "text-white drop-shadow-sm"
              : "text-foreground"
          }`}
        >
          {label}
        </h3>
        {count > 0 && (
          <span
            className={`min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-xs font-bold ${
              variant === "today"
                ? "text-primary bg-white/90"
                : variant === "done"
                  ? "text-primary bg-white/90"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {count}
          </span>
        )}
      </div>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className={`rounded-md p-0.5 transition-colors ${
            variant === "today" || variant === "done"
              ? "text-white/70 hover:bg-white/20 hover:text-white"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
          aria-label="タスクを追加"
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
      )}
    </div>
  );
}

function DroppableColumn({
  id,
  children,
  className,
}: {
  id: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-1 flex-col gap-1.5 overflow-y-auto p-2 transition-colors ${
        isOver ? "bg-primary/5" : ""
      } ${className ?? ""}`}
    >
      {children}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-muted-foreground/50 flex flex-1 items-center justify-center py-8 text-xs">
      {message}
    </div>
  );
}

export function DailyCalendarGrid({
  todayTasks,
  doneTasks,
  futureDays,
  futureTasksByDate,
  onEditTask,
  onToggleStatus,
  onAddTask,
}: Props) {
  return (
    <div className="flex min-w-0 flex-1 overflow-hidden">
      {/* Today column */}
      <div className="border-border/50 bg-primary/5 flex min-w-0 flex-1 flex-col border-r">
        <ColumnHeader label="Today" count={todayTasks.length} variant="today" onAdd={onAddTask} />
        <DroppableColumn id={DROP_ID.TODAY}>
          {todayTasks.length === 0 ? (
            <EmptyState message="タスクをドラッグ" />
          ) : (
            todayTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onToggleStatus={onToggleStatus}
              />
            ))
          )}
        </DroppableColumn>
      </div>

      {/* Done column */}
      <div className="border-border/50 bg-primary/[0.03] flex min-w-0 flex-1 flex-col border-r">
        <ColumnHeader label="Done" count={doneTasks.length} variant="done" />
        <DroppableColumn id={DROP_ID.DONE}>
          {doneTasks.length === 0 ? (
            <EmptyState message="完了タスクなし" />
          ) : (
            doneTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onToggleStatus={onToggleStatus}
              />
            ))
          )}
        </DroppableColumn>
      </div>

      {/* Future day columns */}
      {futureDays.map((day) => {
        const tasks = futureTasksByDate.get(day.dateStr) ?? [];
        return (
          <div
            key={day.dateStr}
            className={`border-border/50 flex min-w-0 flex-1 flex-col border-r last:border-r-0 ${
              day.isWeekend ? "bg-muted/40" : "bg-white"
            }`}
          >
            <div className="border-border/50 border-b py-2.5 text-center">
              <span
                className={`text-sm font-medium ${
                  day.isWeekend
                    ? isSunday(day.dayLabel)
                      ? "text-destructive"
                      : "text-primary"
                    : "text-muted-foreground"
                }`}
              >
                {day.dayLabel}
              </span>
              <span className="text-foreground ml-1 text-sm font-medium">{day.label}</span>
              {tasks.length > 0 && (
                <span className="bg-muted text-muted-foreground ml-1.5 min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-xs font-bold">
                  {tasks.length}
                </span>
              )}
            </div>
            <DroppableColumn id={`${DROP_ID.dayPrefix}${day.dateStr}`}>
              {tasks.length === 0 ? (
                <EmptyState message="タスクなし" />
              ) : (
                tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={onEditTask}
                    onToggleStatus={onToggleStatus}
                  />
                ))
              )}
            </DroppableColumn>
          </div>
        );
      })}
    </div>
  );
}
