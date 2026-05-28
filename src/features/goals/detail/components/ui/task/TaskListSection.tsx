"use client";

import { PiCalendarDotsDuotone, PiPlusBold, PiStackDuotone, PiTrayDuotone } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";

import { TASK_STATUS } from "../../../../constants";
import { TaskListRow } from "./TaskListRow";

import type { Task } from "../../../types/task";

type Props = {
  tasks: Task[];
  goalColor: string | null;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onCreateTask: () => void;
  onTaskClick?: (task: Task) => void;
};

const isScheduled = (task: Task): boolean =>
  task.scheduledDate !== null || task.scheduledStartTime !== null;

/** スケジュール開始時刻（無ければ scheduledDate を 00:00 と見なす）を ms で返す */
const getScheduledOrderKey = (task: Task): number => {
  if (task.scheduledStartTime) return new Date(task.scheduledStartTime).getTime();
  if (task.scheduledDate) return new Date(`${task.scheduledDate}T00:00:00`).getTime();
  return Number.MAX_SAFE_INTEGER;
};

export const TaskListSection = ({
  tasks,
  goalColor,
  onEdit,
  onDelete,
  onCreateTask,
  onTaskClick,
}: Props) => {
  const todoTasks = tasks.filter((t) => t.status !== TASK_STATUS.DONE);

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

  const scheduled = todoTasks
    .filter(isScheduled)
    .sort((a, b) => getScheduledOrderKey(a) - getScheduledOrderKey(b));
  const backlog = todoTasks.filter((t) => !isScheduled(t));

  return (
    <div className="flex flex-col gap-5">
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

      <TaskGroup
        icon={<PiCalendarDotsDuotone className="text-primary size-4" />}
        title="スケジュール済み"
        count={scheduled.length}
        tasks={scheduled}
        goalColor={goalColor}
        onEdit={onEdit}
        onDelete={onDelete}
        onTaskClick={onTaskClick}
        emptyMessage="スケジュールされたタスクはありません"
      />

      <TaskGroup
        icon={<PiStackDuotone className="text-muted-foreground size-4" />}
        title="バックログ"
        count={backlog.length}
        tasks={backlog}
        goalColor={goalColor}
        onEdit={onEdit}
        onDelete={onDelete}
        onTaskClick={onTaskClick}
        emptyMessage="バックログのタスクはありません"
      />
    </div>
  );
};

type TaskGroupProps = {
  icon: React.ReactNode;
  title: string;
  count: number;
  tasks: Task[];
  goalColor: string | null;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onTaskClick?: ((task: Task) => void) | undefined;
  emptyMessage: string;
};

const TaskGroup = ({
  icon,
  title,
  count,
  tasks,
  goalColor,
  onEdit,
  onDelete,
  onTaskClick,
  emptyMessage,
}: TaskGroupProps) => (
  <div className="flex flex-col gap-2">
    <div className="flex items-center gap-2 px-1">
      {icon}
      <h3 className="text-foreground text-sm font-semibold tracking-wide">{title}</h3>
      <span className="text-muted-foreground text-xs font-medium tabular-nums">({count})</span>
    </div>

    {tasks.length > 0 ? (
      <div className="flex flex-col gap-2">
        {tasks.map((t) => (
          <TaskListRow
            key={t.id}
            task={t}
            goalColor={goalColor}
            onEdit={onEdit}
            onDelete={onDelete}
            onTaskClick={onTaskClick}
          />
        ))}
      </div>
    ) : (
      <p className="text-muted-foreground/60 bg-muted/15 rounded-lg px-3 py-3 text-xs">
        {emptyMessage}
      </p>
    )}
  </div>
);
