"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";

import { PomodoroStartButton } from "@features/timer/components/PomodoroStartButton";

import type { DashboardTask } from "../types";

type Props = {
  tasks: DashboardTask[];
  onEditTask: (task: DashboardTask) => void;
  onToggleStatus: (taskId: string) => void;
};

function TodayTaskCard({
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

  const isDone = task.status === "done";
  const goalColor = task.goal?.color ?? "#94a3b8";

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="border-primary/30 rounded-xl border-2 border-dashed p-3 opacity-30"
      >
        <span className="text-sm opacity-0">{task.title}</span>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        borderLeftWidth: "3px",
        borderLeftColor: goalColor,
      }}
      {...attributes}
      {...listeners}
      onClick={() => onEdit(task)}
      className={`cursor-grab rounded-xl border p-3 transition-all duration-200 active:cursor-grabbing ${
        isDone
          ? "bg-gradient-to-r from-emerald-50/60 to-emerald-50/20 shadow-sm"
          : "bg-card shadow-sm hover:-translate-y-0.5 hover:shadow-md"
      }`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(task.id);
          }}
          className={`mt-0.5 flex size-5 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all ${
            isDone
              ? "border-emerald-500 bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
              : "border-muted-foreground/30 hover:border-primary hover:bg-primary/10"
          }`}
          aria-label={isDone ? "未完了に戻す" : "完了にする"}
        >
          {isDone && (
            <motion.svg
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1] }}
              transition={{ duration: 0.3 }}
              width="10"
              height="10"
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
          {task.goal && (
            <div className="mb-1 flex items-center gap-1.5">
              <span
                className="inline-block size-2.5 flex-shrink-0 rounded-full shadow-sm"
                style={{
                  backgroundColor: goalColor,
                  boxShadow: `0 0 6px ${goalColor}40`,
                }}
              />
              <span className="text-muted-foreground truncate text-xs font-medium">
                {task.goal.name}
              </span>
            </div>
          )}
          <p
            className={`text-sm leading-snug font-semibold ${isDone ? "text-muted-foreground line-through" : "text-foreground"}`}
          >
            {task.title}
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            {task.priority && (
              <span
                className={`inline-block rounded-md px-1.5 py-0.5 text-xs font-bold ${
                  task.priority === "high"
                    ? "bg-red-500/15 text-red-600"
                    : task.priority === "medium"
                      ? "bg-amber-500/15 text-amber-600"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {task.priority === "high" ? "高" : task.priority === "medium" ? "中" : "低"}
              </span>
            )}
            <span className="flex-1" />
            {(task.pomodoroCount > 0 || task.estimatedPomodoros) && (
              <span className="flex items-center gap-0.5 rounded-md bg-orange-500/10 px-1.5 py-0.5 text-xs font-bold text-orange-600">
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

export function TodayTaskPanel({ tasks, onEditTask, onToggleStatus }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: "today-panel" });

  const doneTasks = tasks.filter((t) => t.status === "done");
  const todoTasks = tasks.filter((t) => t.status !== "done");
  const completed = doneTasks.length;
  const total = tasks.length;
  const allDone = total > 0 && completed === total;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div
      ref={setNodeRef}
      className={`flex h-full w-80 flex-shrink-0 flex-col border-r bg-white transition-colors ${
        isOver ? "bg-primary/5" : ""
      }`}
    >
      {/* Header */}
      <div className="border-border/50 border-b px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 shadow-sm shadow-amber-400/30">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="text-white"
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </div>
          <div>
            <h2 className="text-foreground text-base font-bold">今日のタスク</h2>
            <p className="text-muted-foreground text-xs">{total} 件</p>
          </div>
        </div>

        {/* Progress bar */}
        {total > 0 && (
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-muted-foreground text-xs">
                {completed}/{total} 完了
              </span>
              {allDone && <span className="text-xs font-bold text-emerald-600">All Done!</span>}
            </div>
            <div className="bg-muted h-2 overflow-hidden rounded-full">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  allDone ? "bg-emerald-500" : "bg-gradient-to-r from-orange-400 to-amber-400"
                }`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Task list */}
      <div className="flex-1 overflow-y-auto p-3">
        {tasks.length === 0 ? (
          <div className="text-muted-foreground flex h-32 items-center justify-center text-center text-sm">
            <p>
              タスクページで今日の曜日に
              <br />
              タスクを割り当てましょう
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {todoTasks.map((task) => (
              <TodayTaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onToggleStatus={onToggleStatus}
              />
            ))}
            {doneTasks.length > 0 && todoTasks.length > 0 && (
              <div className="my-1 flex items-center gap-2">
                <div className="bg-border h-px flex-1" />
                <span className="text-muted-foreground text-xs">完了</span>
                <div className="bg-border h-px flex-1" />
              </div>
            )}
            {doneTasks.map((task) => (
              <TodayTaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onToggleStatus={onToggleStatus}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
