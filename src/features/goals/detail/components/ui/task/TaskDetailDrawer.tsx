"use client";

import { useState } from "react";
import { PiCalendarBlankBold, PiCheckCircleBold, PiClockBold, PiFlagBold } from "react-icons/pi";

import { DescriptionField } from "@shared/components/ui/DescriptionField";
import { DetailInfoCard, DetailInfoRow } from "@shared/components/ui/DetailInfoCard";
import { Drawer } from "@shared/components/ui/Drawer";
import { DrawerActionButton } from "@shared/components/ui/DrawerActionButton";
import { PriorityBadge } from "@shared/components/ui/PriorityBadge";
import { SegmentControl } from "@shared/components/ui/SegmentControl";
import { formatDateWithDay } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import { TASK_PRIORITY } from "../../../../constants";

import type { Milestone } from "../../../types/milestone";
import type { Task, TaskStatus } from "../../../types/task";

type Props = {
  task: Task | null;
  open: boolean;
  onClose: () => void;
  milestones: Milestone[];
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onChangeStatus: (task: Task, status: TaskStatus) => void;
};

/* ── Detail content ── */

const TASK_STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: "todo", label: "未完了" },
  { value: "in_progress", label: "進行中" },
  { value: "done", label: "完了" },
];

const DetailContent = ({
  task,
  milestones,
  onChangeStatus,
}: {
  task: Task;
  milestones: Milestone[];
  onChangeStatus: (task: Task, status: TaskStatus) => void;
}) => {
  const isDone = task.status === "done";
  const deadline = task.deadline ? formatDateWithDay(task.deadline) : null;
  const milestone = task.milestoneId
    ? (milestones.find((m) => m.id === task.milestoneId) ?? null)
    : null;

  return (
    <div className="flex flex-col gap-5">
      <p
        className={cn(
          "text-lg leading-snug font-bold sm:text-xl",
          isDone && "text-muted-foreground line-through",
        )}
      >
        {task.title}
      </p>

      {/* ステータス切り替え */}
      <div>
        <p className="text-muted-foreground mb-2 text-xs font-semibold">ステータス</p>
        <SegmentControl
          value={task.status}
          onChange={(status) => {
            if (task.status !== status) onChangeStatus(task, status);
          }}
          options={TASK_STATUS_OPTIONS}
        />
      </div>

      {task.priority === TASK_PRIORITY.HIGH && (
        <div className="flex flex-wrap gap-2">
          <PriorityBadge />
        </div>
      )}

      <DetailInfoCard>
        {milestone && (
          <DetailInfoRow
            icon={<PiFlagBold className="size-4" />}
            label="マイルストーン"
            value={milestone.title}
          />
        )}
        {deadline && (
          <DetailInfoRow
            icon={<PiClockBold className="size-4" />}
            label="締切"
            value={deadline}
            iconClassName="text-destructive"
            valueClassName="text-destructive font-semibold"
          />
        )}
        {task.scheduledDate && (
          <DetailInfoRow
            icon={<PiCalendarBlankBold className="size-4" />}
            label="予定日"
            value={formatDateWithDay(task.scheduledDate!)}
          />
        )}
        {isDone && task.completedAt && (
          <DetailInfoRow
            icon={<PiCheckCircleBold className="size-4" />}
            label="完了日"
            value={formatDateWithDay(task.completedAt!)}
            iconClassName="text-emerald-500"
          />
        )}
        {!milestone && !deadline && !task.scheduledDate && !(isDone && task.completedAt) && null}
      </DetailInfoCard>

      <DescriptionField value={task.description} />
    </div>
  );
};

/* ── Footer actions ── */

const DetailFooter = ({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) => {
  return (
    <div className="border-border flex flex-col gap-2 border-t pt-5">
      <DrawerActionButton variant="edit" onClick={onEdit} />
      <DrawerActionButton variant="delete" label="タスクを削除" onClick={onDelete} />
    </div>
  );
};

/* ── Main component ── */

export const TaskDetailDrawer = ({
  task,
  open,
  onClose,
  milestones,
  onEdit,
  onDelete,
  onChangeStatus,
}: Props) => {
  const [cachedTask, setCachedTask] = useState<Task | null>(null);
  const [optimisticStatus, setOptimisticStatus] = useState<TaskStatus | null>(null);

  if (task !== null && task !== cachedTask) {
    setCachedTask(task);
    setOptimisticStatus(null);
  }
  const baseTask = task ?? cachedTask;
  const displayTask = baseTask
    ? optimisticStatus !== null
      ? { ...baseTask, status: optimisticStatus }
      : baseTask
    : null;

  const handleChangeStatus = (t: Task, status: TaskStatus) => {
    setOptimisticStatus(status);
    onChangeStatus(t, status);
  };

  if (!displayTask) return null;

  return (
    <Drawer open={open} onClose={onClose} title="タスク詳細">
      <DetailContent
        task={displayTask}
        milestones={milestones}
        onChangeStatus={handleChangeStatus}
      />
      <DetailFooter
        onEdit={() => {
          onClose();
          onEdit(displayTask);
        }}
        onDelete={() => {
          onDelete(displayTask);
          onClose();
        }}
      />
    </Drawer>
  );
};
