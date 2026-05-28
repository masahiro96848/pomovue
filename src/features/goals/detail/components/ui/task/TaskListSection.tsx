"use client";

import { useState } from "react";
import { PiPlusBold, PiTrayDuotone } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";
import { cn } from "@shared/lib/utils";

import { TASK_STATUS } from "../../../../constants";
import { TaskListRow } from "./TaskListRow";

import type { KanbanTask } from "@features/tasks/types/kanban";

type Props = {
  tasks: KanbanTask[];
  goalColor: string | null;
  onCreateTask: () => void;
  onTaskClick?: (task: KanbanTask) => void;
};

type TaskListTab = "overdue" | "scheduled" | "backlog";

const toLocalDateStr = (d: Date): string => {
  const yyyy = d.getFullYear();
  const mm = (d.getMonth() + 1).toString().padStart(2, "0");
  const dd = d.getDate().toString().padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const getTodayLocalDateStr = (): string => toLocalDateStr(new Date());

const getScheduledLocalDateStr = (task: KanbanTask): string | null => {
  if (task.scheduledStartTime) return toLocalDateStr(new Date(task.scheduledStartTime));
  if (task.scheduledDate) return task.scheduledDate.slice(0, 10);
  return null;
};

const isScheduled = (task: KanbanTask): boolean => getScheduledLocalDateStr(task) !== null;

const isOverdue = (task: KanbanTask, todayStr: string): boolean => {
  if (task.status === TASK_STATUS.DONE) return false;
  const dateStr = getScheduledLocalDateStr(task);
  return dateStr !== null && dateStr < todayStr;
};

const getScheduledOrderKey = (task: KanbanTask): number => {
  if (task.scheduledStartTime) return new Date(task.scheduledStartTime).getTime();
  if (task.scheduledDate) return new Date(`${task.scheduledDate}T00:00:00`).getTime();
  return Number.MAX_SAFE_INTEGER;
};

const EMPTY_MESSAGE: Record<TaskListTab, string> = {
  overdue: "期限切れのタスクはありません",
  scheduled: "今日以降のスケジュールはありません",
  backlog: "バックログのタスクはありません",
};

export const TaskListSection = ({ tasks, goalColor, onCreateTask, onTaskClick }: Props) => {
  const todoTasks = tasks.filter((t) => t.status !== TASK_STATUS.DONE);
  const todayStr = getTodayLocalDateStr();

  const overdue = todoTasks
    .filter((t) => isOverdue(t, todayStr))
    .sort((a, b) => getScheduledOrderKey(a) - getScheduledOrderKey(b));
  const scheduled = todoTasks
    .filter((t) => isScheduled(t) && !isOverdue(t, todayStr))
    .sort((a, b) => getScheduledOrderKey(a) - getScheduledOrderKey(b));
  const backlog = todoTasks.filter((t) => !isScheduled(t));

  const [activeTab, setActiveTab] = useState<TaskListTab>("backlog");

  if (todoTasks.length === 0) {
    return (
      <div className="text-muted-foreground/60 bg-muted/20 flex flex-col items-center gap-3 rounded-xl px-4 py-10 text-center text-sm">
        <PiTrayDuotone className="size-8 opacity-40" />
        <p>未完了タスクはありません</p>
        <Button variant="outline" size="sm" onClick={onCreateTask}>
          <PiPlusBold className="size-3.5" />
          タスクを追加
        </Button>
      </div>
    );
  }

  const shownTasks =
    activeTab === "overdue" ? overdue : activeTab === "scheduled" ? scheduled : backlog;

  return (
    <div className="flex flex-col gap-4">
      {/* セクションヘッダー */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-foreground text-lg font-semibold">
          タスク{" "}
          <span className="text-muted-foreground text-sm font-medium">({todoTasks.length})</span>
        </h2>
        <Button variant="outline" size="sm" onClick={onCreateTask}>
          <PiPlusBold className="size-3.5" />
          タスクを追加
        </Button>
      </div>

      <TaskListTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        overdueCount={overdue.length}
        scheduledCount={scheduled.length}
        backlogCount={backlog.length}
      />

      {shownTasks.length > 0 ? (
        <div className="flex flex-col gap-2">
          {shownTasks.map((t) => (
            <TaskListRow key={t.id} task={t} goalColor={goalColor} onTaskClick={onTaskClick} />
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground/60 bg-muted/15 rounded-lg px-3 py-6 text-center text-xs">
          {EMPTY_MESSAGE[activeTab]}
        </p>
      )}
    </div>
  );
};

type TaskListTabsProps = {
  activeTab: TaskListTab;
  onChange: (tab: TaskListTab) => void;
  overdueCount: number;
  scheduledCount: number;
  backlogCount: number;
};

const TaskListTabs = ({
  activeTab,
  onChange,
  overdueCount,
  scheduledCount,
  backlogCount,
}: TaskListTabsProps) => {
  const items: { value: TaskListTab; label: string; count: number; destructive?: boolean }[] = [
    { value: "backlog", label: "バックログ", count: backlogCount },
    { value: "scheduled", label: "スケジュール済み", count: scheduledCount },
    { value: "overdue", label: "期限切れ", count: overdueCount, destructive: true },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map(({ value, label, count, destructive }) => {
        const isActive = value === activeTab;
        const hasAlert = destructive && count > 0;
        return (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
              isActive
                ? hasAlert
                  ? "bg-destructive text-white"
                  : "bg-primary text-white"
                : hasAlert
                  ? "bg-destructive/10 text-destructive hover:bg-destructive/15"
                  : "bg-muted text-muted-foreground hover:bg-muted/80",
            )}
          >
            {label}
            <span
              className={cn(
                "text-xs font-semibold tabular-nums",
                isActive
                  ? "text-white/80"
                  : hasAlert
                    ? "text-destructive/80"
                    : "text-muted-foreground/60",
              )}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
};
