"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { useState } from "react";
import {
  PiCaretDownBold,
  PiCaretRightBold,
  PiCheckBold,
  PiPlusBold,
  PiStarFill,
} from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { PomodoroStartButton } from "@features/pomodoroTimer/components/PomodoroStartButton";

import { DEFAULT_GOAL_COLOR, DROP_ID, TASK_STATUS, isSunday } from "../../constants";

import type { DashboardTask } from "../../types/dashboard";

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
  onEditTask: (task: DashboardTask, rect: DOMRect) => void;
  onToggleStatus: (taskId: string) => void;
  onAddTask: () => void;
  selectedTaskId?: string | null | undefined;
};

function TaskCard({
  task,
  onEdit,
  onToggleStatus,
  isSelected,
}: {
  task: DashboardTask;
  onEdit: (task: DashboardTask, rect: DOMRect) => void;
  onToggleStatus: (taskId: string) => void;
  isSelected?: boolean;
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
      onClick={(e) => onEdit(task, e.currentTarget.getBoundingClientRect())}
      className={cn(
        "cursor-grab rounded-lg border p-2 transition-all duration-200 active:cursor-grabbing",
        !hasGoal && "border-l-border/50 border-l-2",
        isSelected
          ? "ring-primary/40 bg-primary/5 shadow-md ring-2"
          : isDone
            ? "from-primary/10 to-primary/5 bg-gradient-to-r shadow-sm"
            : "bg-card shadow-sm hover:-translate-y-0.5 hover:shadow-md",
      )}
    >
      <div className="flex items-start gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(task.id);
          }}
          className={cn(
            "mt-0.5 flex size-4 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all",
            isDone
              ? "border-primary bg-primary shadow-primary/30 text-white shadow-sm"
              : "border-muted-foreground/30 hover:border-primary hover:bg-primary/10",
          )}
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
            className={cn(
              "text-xs leading-snug font-semibold",
              isDone ? "text-muted-foreground line-through" : "text-foreground",
            )}
          >
            {task.title}
          </p>
          <div className="mt-1 flex items-center gap-1">
            {task.goal && (
              <span
                className="max-w-[70px] truncate rounded px-1 py-0.5 text-[9px] font-semibold text-white sm:max-w-[70px]"
                style={{ backgroundColor: task.goal.color ?? "#94a3b8" }}
              >
                {task.goal.name}
              </span>
            )}
            <span className="flex-1" />
            {(task.pomodoroCount > 0 || task.estimatedPomodoros) && (
              <span className="bg-primary/10 text-primary flex items-center gap-0.5 rounded-md px-1 py-0.5 text-[10px] font-bold tabular-nums">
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
      className={cn(
        "flex items-center justify-between px-3 py-2.5",
        variant === "today" && "bg-primary text-white",
        variant === "done" && "bg-primary/15 text-primary",
      )}
    >
      <div className="flex items-center gap-2">
        {variant === "today" && <PiStarFill className="size-3.5 drop-shadow-sm" />}
        {variant === "done" && <PiCheckBold className="size-3.5" />}
        <h3
          className={cn(
            "text-sm font-bold",
            variant === "today" && "text-white drop-shadow-sm",
            variant === "done" && "text-primary",
            variant === "day" && "text-foreground",
          )}
        >
          {label}
        </h3>
        {count > 0 && (
          <span
            className={cn(
              "min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-xs font-bold",
              variant === "today" && "text-primary bg-white/90",
              variant === "done" && "bg-primary/20 text-primary",
              variant === "day" && "bg-muted text-muted-foreground",
            )}
          >
            {count}
          </span>
        )}
      </div>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className={cn(
            "rounded-md p-0.5 transition-colors",
            variant === "today"
              ? "text-white/70 hover:bg-white/20 hover:text-white"
              : "text-muted-foreground hover:text-foreground hover:bg-muted",
          )}
          aria-label="タスクを追加"
        >
          <PiPlusBold className="size-4" />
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
      className={cn(
        "flex flex-1 flex-col gap-1.5 overflow-y-auto p-2 transition-colors",
        isOver && "bg-primary/5 ring-primary/20 ring-2 ring-inset",
        className,
      )}
    >
      {children}
    </div>
  );
}

function EmptyColumnState({ message }: { message: string }) {
  return (
    <div className="text-muted-foreground/50 flex flex-1 items-center justify-center py-8 text-xs">
      {message}
    </div>
  );
}

/* ─── Mobile: vertical stacked layout ─── */

function MobileDailyView({
  todayTasks,
  doneTasks,
  futureDays,
  futureTasksByDate,
  onEditTask,
  onToggleStatus,
  onAddTask,
  selectedTaskId,
}: Props) {
  const [doneOpen, setDoneOpen] = useState(false);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      {/* Today section */}
      <div className="bg-primary/5 border-b">
        <div className="bg-primary flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <PiStarFill className="size-4 text-white drop-shadow-sm" />
            <h2 className="text-base font-bold text-white drop-shadow-sm">Today</h2>
            <span className="text-primary min-w-[22px] rounded-full bg-white/90 px-2 py-0.5 text-center text-xs font-bold">
              {todayTasks.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onAddTask}
            className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-white/80 transition-colors hover:text-white"
          >
            <PiPlusBold className="size-4" />
            追加
          </button>
        </div>
        <DroppableColumn id={DROP_ID.TODAY} className="gap-2 p-3">
          {todayTasks.length === 0 ? (
            <div className="text-muted-foreground/50 flex items-center justify-center rounded-xl border border-dashed py-10 text-sm">
              + ボタンからタスクを追加
            </div>
          ) : (
            todayTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onToggleStatus={onToggleStatus}
                isSelected={selectedTaskId === task.id}
              />
            ))
          )}
        </DroppableColumn>
      </div>

      {/* Done section (collapsible) */}
      <div className="border-b">
        <button
          type="button"
          onClick={() => setDoneOpen(!doneOpen)}
          className="flex min-h-[48px] w-full items-center gap-2 px-4 py-3"
        >
          {doneOpen ? (
            <PiCaretDownBold className="text-muted-foreground size-3.5" />
          ) : (
            <PiCaretRightBold className="text-muted-foreground size-3.5" />
          )}
          <PiCheckBold className="text-primary size-4" />
          <span className="text-primary text-base font-bold">Done</span>
          <span className="bg-primary/15 text-primary min-w-[22px] rounded-full px-2 py-0.5 text-center text-xs font-bold">
            {doneTasks.length}
          </span>
        </button>
        {doneOpen && (
          <DroppableColumn id={DROP_ID.DONE} className="gap-2 px-3 pt-0 pb-3">
            {doneTasks.length === 0 ? (
              <div className="text-muted-foreground/50 py-4 text-center text-sm">
                完了タスクなし
              </div>
            ) : (
              doneTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={onEditTask}
                  onToggleStatus={onToggleStatus}
                  isSelected={selectedTaskId === task.id}
                />
              ))
            )}
          </DroppableColumn>
        )}
      </div>

      {/* Coming up — future days */}
      <div className="px-4 pt-3 pb-1">
        <h2 className="text-muted-foreground text-sm font-bold">Coming up</h2>
      </div>
      <div className="flex flex-col gap-1 px-3 pb-4">
        {futureDays.map((day) => {
          const tasks = futureTasksByDate.get(day.dateStr) ?? [];
          const isExpanded = expandedDay === day.dateStr;

          return (
            <div key={day.dateStr}>
              <button
                type="button"
                onClick={() => setExpandedDay(isExpanded ? null : day.dateStr)}
                className={cn(
                  "flex min-h-[48px] w-full items-center gap-3 rounded-xl px-4 py-3 transition-colors",
                  isExpanded ? "bg-muted" : "hover:bg-muted/50",
                )}
              >
                {isExpanded ? (
                  <PiCaretDownBold className="text-muted-foreground size-3.5 flex-shrink-0" />
                ) : (
                  <PiCaretRightBold className="text-muted-foreground size-3.5 flex-shrink-0" />
                )}
                <span
                  className={cn(
                    "text-sm font-bold",
                    day.isWeekend
                      ? isSunday(day.dayLabel)
                        ? "text-destructive"
                        : "text-primary"
                      : "text-foreground",
                  )}
                >
                  {day.dayLabel}
                </span>
                <span className="text-foreground text-sm">{day.label}</span>
                <span className="flex-1" />
                {tasks.length > 0 && (
                  <span className="bg-muted text-muted-foreground min-w-[22px] rounded-full px-2 py-0.5 text-center text-xs font-bold">
                    {tasks.length}
                  </span>
                )}
              </button>
              {isExpanded && (
                <DroppableColumn
                  id={`${DROP_ID.dayPrefix}${day.dateStr}`}
                  className="gap-2 px-3 pt-1 pb-2"
                >
                  {tasks.length === 0 ? (
                    <div className="text-muted-foreground/50 py-4 text-center text-sm">
                      タスクなし
                    </div>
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
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Desktop: original horizontal columns ─── */

function DesktopDailyView({
  todayTasks,
  doneTasks,
  futureDays,
  futureTasksByDate,
  onEditTask,
  onToggleStatus,
  onAddTask,
  selectedTaskId,
}: Props) {
  return (
    <div className="flex min-w-0 flex-1 overflow-hidden">
      {/* Today column */}
      <div className="border-border/50 bg-primary/5 flex min-w-0 flex-1 flex-col border-r">
        <ColumnHeader label="Today" count={todayTasks.length} variant="today" onAdd={onAddTask} />
        <DroppableColumn id={DROP_ID.TODAY}>
          {todayTasks.length === 0 ? (
            <EmptyColumnState message="+ ボタンからタスクを追加、または他の日からドラッグ" />
          ) : (
            todayTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onToggleStatus={onToggleStatus}
                isSelected={selectedTaskId === task.id}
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
            <EmptyColumnState message="完了タスクなし" />
          ) : (
            doneTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onToggleStatus={onToggleStatus}
                isSelected={selectedTaskId === task.id}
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
            className={cn(
              "border-border/50 flex min-w-0 flex-1 flex-col border-r last:border-r-0",
              day.isWeekend ? "bg-muted/40" : "bg-white",
            )}
          >
            <div className="border-border/50 border-b py-2.5 text-center">
              <span
                className={cn(
                  "text-sm font-medium",
                  day.isWeekend
                    ? isSunday(day.dayLabel)
                      ? "text-destructive"
                      : "text-primary"
                    : "text-muted-foreground",
                )}
              >
                {day.dayLabel}
              </span>
              <span className="text-foreground ml-1 text-sm font-medium">{day.label}</span>
              {tasks.length > 0 && (
                <span className="bg-muted text-muted-foreground ml-1.5 min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-xs font-bold tabular-nums">
                  {tasks.length}
                </span>
              )}
            </div>
            <DroppableColumn id={`${DROP_ID.dayPrefix}${day.dateStr}`}>
              {tasks.length === 0 ? (
                <EmptyColumnState message="タスクなし" />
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

/* ─── Export: switches between mobile / desktop ─── */

export function DailyCalendarGrid(props: Props) {
  return (
    <>
      <div className="flex min-h-0 flex-1 sm:hidden">
        <MobileDailyView {...props} />
      </div>
      <div className="hidden min-w-0 flex-1 sm:flex">
        <DesktopDailyView {...props} />
      </div>
    </>
  );
}
