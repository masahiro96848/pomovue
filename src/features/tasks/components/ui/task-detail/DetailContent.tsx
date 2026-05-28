"use client";

import { useMemo } from "react";
import {
  PiCalendarBlankBold,
  PiCheckCircleBold,
  PiClockBold,
  PiFlagBold,
  PiTargetBold,
  PiTimerBold,
} from "react-icons/pi";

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
import { PropertyRow } from "./PropertyRow";

import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { KanbanTask } from "../../../types/kanban";

type Props = {
  task: KanbanTask;
  goals: Goal[];
  onUpdateField: (partial: UpdateTaskInput) => Promise<void>;
};

const PRIORITY_OPTIONS = [
  { value: "", label: "なし" },
  { value: "high", label: "高" },
];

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

  const handlePriorityChange = (value: string): void => {
    void onUpdateField({ priority: value === "high" ? TASK_PRIORITY.HIGH : null });
  };

  const handleDateChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const next = event.target.value;
    void onUpdateField({ scheduledDate: next || null });
  };

  const handleStartTimeChange = (next: string): void => {
    if (next === "") {
      void onUpdateField({
        scheduledDate: null,
        scheduledStartTime: null,
        scheduledEndTime: null,
      });
      return;
    }
    void onUpdateField({
      scheduledStartTime: buildIsoFromDateAndTime(scheduledDateStr, next),
    });
  };

  const handleEndTimeChange = (next: string): void => {
    if (next === "") {
      void onUpdateField({ scheduledEndTime: null });
      return;
    }
    void onUpdateField({
      scheduledEndTime: buildIsoFromDateAndTime(scheduledDateStr, next),
    });
  };

  const handleUnschedule = (): void => {
    void onUpdateField({
      scheduledDate: null,
      scheduledStartTime: null,
      scheduledEndTime: null,
    });
  };

  const isScheduled = task.scheduledStartTime !== null;

  return (
    <div className="flex flex-col gap-5">
      {/* タイトル — 見出し風 */}
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={handleTitleBlur}
        placeholder="タスク名"
        className={cn(
          "placeholder:text-muted-foreground/40 w-full border-none bg-transparent text-2xl font-bold outline-none",
          isDone && "text-muted-foreground line-through",
        )}
      />

      {/* プロパティ一覧 */}
      <div className="border-border flex flex-col gap-0.5 border-y py-2">
        <PropertyRow icon={<PiTargetBold className="size-3.5" />} label="ゴール">
          <Select
            value={task.goalId ?? ""}
            onChange={handleGoalChange}
            options={goalOptions}
            placeholder="なし"
          />
        </PropertyRow>

        <PropertyRow icon={<PiCalendarBlankBold className="size-3.5" />} label="日付">
          <input
            type="date"
            value={scheduledDateStr}
            onChange={handleDateChange}
            className="bg-card hover:bg-muted focus-visible:ring-ring/50 w-full rounded-md border-none px-2 py-1.5 text-sm transition-colors outline-none focus-visible:ring-2"
          />
        </PropertyRow>

        <PropertyRow icon={<PiClockBold className="size-3.5" />} label="開始時刻">
          <Select
            value={startTimeHM}
            onChange={handleStartTimeChange}
            options={TIME_OPTIONS}
            placeholder="--:--"
          />
        </PropertyRow>

        <PropertyRow icon={<PiClockBold className="size-3.5" />} label="終了時刻">
          <Select
            value={endTimeHM}
            onChange={handleEndTimeChange}
            options={TIME_OPTIONS}
            placeholder="--:--"
          />
        </PropertyRow>

        <PropertyRow icon={<PiTimerBold className="size-3.5" />} label="ポモドーロ">
          <div className="px-2 py-1.5 text-sm tabular-nums">
            <span className="font-semibold">{task.pomodoroCount}</span>
            {task.estimatedPomodoros ? (
              <span className="text-muted-foreground"> / {task.estimatedPomodoros}</span>
            ) : null}
            <span className="text-muted-foreground"> 回</span>
            {task.totalMinutes > 0 && (
              <span className="text-muted-foreground ml-2">
                ({formatMinutes(task.totalMinutes)})
              </span>
            )}
          </div>
        </PropertyRow>

        <PropertyRow icon={<PiFlagBold className="size-3.5" />} label="優先度">
          <Select
            value={task.priority === TASK_PRIORITY.HIGH ? "high" : ""}
            onChange={handlePriorityChange}
            options={PRIORITY_OPTIONS}
            placeholder="なし"
          />
        </PropertyRow>

        {isDone && completedDate && (
          <PropertyRow icon={<PiCheckCircleBold className="size-3.5" />} label="完了日">
            <div className="px-2 py-1.5 text-sm">{completedDate}</div>
          </PropertyRow>
        )}
      </div>

      {isScheduled && (
        <button
          type="button"
          onClick={handleUnschedule}
          className="text-muted-foreground hover:text-foreground hover:bg-muted self-start rounded-md px-2 py-1 text-xs font-medium transition-colors"
        >
          × 予定を解除する
        </button>
      )}

      {/* 説明 */}
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        onBlur={handleDescriptionBlur}
        rows={3}
        placeholder="説明を追加..."
        className="placeholder:text-muted-foreground/40 hover:bg-muted/30 focus-visible:ring-ring/50 -mx-2 w-[calc(100%+1rem)] resize-y rounded-md border-none bg-transparent px-2 py-1.5 text-sm transition-colors outline-none focus-visible:ring-2"
      />

      <HistorySection entries={history} isLoading={isHistoryLoading} />
    </div>
  );
};
