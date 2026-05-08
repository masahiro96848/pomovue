"use client";

import {
  PiCalendarBlankBold,
  PiCheckCircleBold,
  PiClockBold,
  PiTargetBold,
  PiTimerBold,
} from "react-icons/pi";

import { DescriptionField } from "@shared/components/ui/DescriptionField";
import { DetailInfoCard, DetailInfoRow } from "@shared/components/ui/DetailInfoCard";
import { PriorityBadge } from "@shared/components/ui/PriorityBadge";
import { formatDateWithDay, formatMinutes, formatTimeString } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import { TASK_PRIORITY, TASK_STATUS } from "../../../constants";

import type { KanbanTask } from "../../../types/kanban";

const STATUS_CONFIG: Record<string, { label: string; bg: string }> = {
  [TASK_STATUS.TODO]: { label: "未完了", bg: "bg-blue-50 text-blue-700" },
  [TASK_STATUS.IN_PROGRESS]: { label: "進行中", bg: "bg-sky-50 text-sky-700" },
  [TASK_STATUS.DONE]: { label: "完了", bg: "bg-emerald-50 text-emerald-700" },
};

export const DetailContent = ({ task }: { task: KanbanTask }) => {
  const isDone = task.status === TASK_STATUS.DONE;
  const status = STATUS_CONFIG[task.status] ?? { label: "未完了", bg: "bg-blue-50 text-blue-700" };
  const scheduledDate = task.scheduledDate ? formatDateWithDay(task.scheduledDate) : null;
  const deadline = task.deadline ? formatDateWithDay(task.deadline) : null;
  const completedDate = task.completedAt ? formatDateWithDay(task.completedAt) : null;
  const startTime = task.scheduledStartTime ? formatTimeString(task.scheduledStartTime) : null;
  const endTime = task.scheduledEndTime ? formatTimeString(task.scheduledEndTime) : null;
  const hasTimeRange = startTime || endTime;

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

      <div className="flex flex-wrap gap-2">
        <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", status.bg)}>
          {status.label}
        </span>
        {task.priority === TASK_PRIORITY.HIGH && <PriorityBadge />}
      </div>

      <DetailInfoCard>
        {task.goal && (
          <DetailInfoRow
            icon={<PiTargetBold className="size-4" />}
            label="ゴール"
            value={
              <div className="flex items-center gap-1.5">
                <span
                  className="size-2.5 shrink-0 rounded"
                  style={{ backgroundColor: task.goal.color ?? "#94a3b8" }}
                />
                <span>{task.goal.name}</span>
              </div>
            }
          />
        )}
        {scheduledDate && (
          <DetailInfoRow
            icon={<PiCalendarBlankBold className="size-4" />}
            label="予定日"
            value={scheduledDate}
          />
        )}
        {hasTimeRange && (
          <DetailInfoRow
            icon={<PiClockBold className="size-4" />}
            label="時間"
            value={
              <span className="tabular-nums">
                {startTime ?? "--:--"} - {endTime ?? "--:--"}
              </span>
            }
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
        <DetailInfoRow
          icon={<PiTimerBold className="size-4" />}
          label="ポモドーロ"
          value={
            <span className="tabular-nums">
              {task.pomodoroCount}
              {task.estimatedPomodoros ? ` / ${task.estimatedPomodoros}` : ""} 回
            </span>
          }
        />
        {task.totalMinutes > 0 && (
          <DetailInfoRow
            icon={<PiClockBold className="size-4" />}
            label="作業時間"
            value={<span className="tabular-nums">{formatMinutes(task.totalMinutes)}</span>}
          />
        )}
        {isDone && completedDate && (
          <DetailInfoRow
            icon={<PiCheckCircleBold className="size-4" />}
            label="完了日"
            value={completedDate}
            iconClassName="text-emerald-500"
          />
        )}
        {!task.goal &&
          !scheduledDate &&
          !deadline &&
          !hasTimeRange &&
          task.pomodoroCount === 0 &&
          null}
      </DetailInfoCard>

      <DescriptionField value={task.description} />
    </div>
  );
};
