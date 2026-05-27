"use client";

import { useMemo } from "react";
import { PiCheckCircleBold, PiClockBold, PiTimerBold } from "react-icons/pi";

import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { PriorityToggle } from "@shared/components/ui/PriorityToggle";
import { Select } from "@shared/components/ui/Select";
import { useSyncedState } from "@shared/hooks/useSyncedState";
import { formatDateWithDay, formatMinutes } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import { TASK_PRIORITY, TASK_STATUS } from "../../../constants";
import { useGetTaskHistory } from "../../../hooks/query/useGetTaskHistory";
import {
  TIME_OPTIONS,
  buildIsoFromDateAndTime,
  extractHourMinute,
} from "../../../lib/time-options";

import { HistorySection } from "./HistorySection";

import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { KanbanTask } from "../../../types/kanban";

type Props = {
  task: KanbanTask;
  goals: Goal[];
  onUpdateField: (partial: UpdateTaskInput) => Promise<void>;
};

export const DetailContent = ({ task, goals, onUpdateField }: Props) => {
  const isDone = task.status === TASK_STATUS.DONE;
  const completedDate = task.completedAt ? formatDateWithDay(task.completedAt) : null;
  const { data: history, isLoading: isHistoryLoading } = useGetTaskHistory(task.id);

  const scheduledDateStr = task.scheduledDate?.slice(0, 10) ?? "";
  const startTimeHM = extractHourMinute(task.scheduledStartTime);
  const endTimeHM = extractHourMinute(task.scheduledEndTime);

  const [title, setTitle] = useSyncedState<string>(task.title);
  const [description, setDescription] = useSyncedState<string>(task.description ?? "");

  const goalOptions = useMemo(
    () => [
      { value: "", label: "なし" },
      ...goals.map((g) => ({
        value: g.id,
        label: g.name,
        icon: g.color ? (
          <span className="inline-block size-3 rounded-full" style={{ backgroundColor: g.color }} />
        ) : undefined,
      })),
    ],
    [goals],
  );

  const handleTitleBlur = (): void => {
    const next = title.trim();
    if (!next || next === task.title) {
      setTitle(task.title);
      return;
    }
    void onUpdateField({ title: next });
  };

  const handleDescriptionBlur = (): void => {
    const next = description;
    const current = task.description ?? "";
    if (next === current) return;
    void onUpdateField({ description: next === "" ? null : next });
  };

  const handleGoalChange = (goalId: string): void => {
    void onUpdateField({ goalId: goalId === "" ? null : goalId });
  };

  const handlePriorityChange = (checked: boolean): void => {
    void onUpdateField({ priority: checked ? TASK_PRIORITY.HIGH : null });
  };

  const handleDateChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const next = event.target.value;
    void onUpdateField({ scheduledDate: next || null });
  };

  const handleStartTimeChange = (next: string): void => {
    void onUpdateField({
      scheduledStartTime: buildIsoFromDateAndTime(scheduledDateStr, next),
    });
  };

  const handleEndTimeChange = (next: string): void => {
    void onUpdateField({
      scheduledEndTime: buildIsoFromDateAndTime(scheduledDateStr, next),
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="detail-title">タスク名</Label>
        <Input
          id="detail-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={handleTitleBlur}
          className={cn(isDone && "text-muted-foreground line-through")}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="detail-date">日付</Label>
          <Input
            id="detail-date"
            type="date"
            value={scheduledDateStr}
            onChange={handleDateChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>開始時刻</Label>
          <Select
            value={startTimeHM}
            onChange={handleStartTimeChange}
            options={TIME_OPTIONS}
            placeholder="--:--"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>終了時刻</Label>
          <Select
            value={endTimeHM}
            onChange={handleEndTimeChange}
            options={TIME_OPTIONS}
            placeholder="--:--"
          />
        </div>
      </div>

      {goals.length > 0 && (
        <div className="flex flex-col gap-2">
          <Label>ゴール</Label>
          <Select
            value={task.goalId ?? ""}
            onChange={handleGoalChange}
            options={goalOptions}
            placeholder="なし"
          />
        </div>
      )}

      <PriorityToggle
        checked={task.priority === TASK_PRIORITY.HIGH}
        onChange={handlePriorityChange}
      />

      <div className="flex flex-col gap-2">
        <Label htmlFor="detail-description">説明（任意）</Label>
        <textarea
          id="detail-description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onBlur={handleDescriptionBlur}
          placeholder="タスクの詳細を入力"
          className="border-input bg-muted/40 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-lg border px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-2"
        />
      </div>

      <div className="border-border bg-muted/30 flex flex-col gap-3 rounded-2xl border p-4">
        <div className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          実績
        </div>
        <div className="flex items-center gap-3 text-sm">
          <PiTimerBold className="text-muted-foreground size-4" />
          <span className="text-muted-foreground">ポモドーロ</span>
          <span className="tabular-nums">
            {task.pomodoroCount}
            {task.estimatedPomodoros ? ` / ${task.estimatedPomodoros}` : ""} 回
          </span>
        </div>
        {task.totalMinutes > 0 && (
          <div className="flex items-center gap-3 text-sm">
            <PiClockBold className="text-muted-foreground size-4" />
            <span className="text-muted-foreground">作業時間</span>
            <span className="tabular-nums">{formatMinutes(task.totalMinutes)}</span>
          </div>
        )}
        {isDone && completedDate && (
          <div className="flex items-center gap-3 text-sm">
            <PiCheckCircleBold className="size-4 text-emerald-500" />
            <span className="text-muted-foreground">完了日</span>
            <span>{completedDate}</span>
          </div>
        )}
      </div>

      <HistorySection entries={history} isLoading={isHistoryLoading} />
    </div>
  );
};
