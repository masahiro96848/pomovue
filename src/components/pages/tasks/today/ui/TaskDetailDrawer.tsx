import { useMemo, useState } from "react";
import {
  PiCalendarBlankBold,
  PiCheckCircleBold,
  PiClockBold,
  PiFlagBold,
  PiPlayCircleFill,
  PiStopCircleBold,
  PiTargetBold,
  PiTimerBold,
  PiTrashBold,
} from "react-icons/pi";

import { Drawer } from "@shared/components/ui/Drawer";
import { Select } from "@shared/components/ui/Select";
import { useSyncedState } from "@shared/hooks/useSyncedState";
import { formatMinutes } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";
import { POMODORO_STATUS, usePomodoro } from "@shared/pomodoro";

import {
  TIME_OPTIONS,
  buildLocalIso,
  computeEstimatedPomodoros,
  extractHourMinute,
} from "../../shared/lib/time-options";

import { DetailPropertyRow } from "./DetailPropertyRow";

import type { CalendarTask, TaskGoal } from "../../shared/types";

type Props = {
  task: CalendarTask | null;
  open: boolean;
  goals: TaskGoal[];
  onClose: () => void;
  onUpdateField: (taskId: string, partial: Partial<CalendarTask>) => void;
  onToggleStatus: (taskId: string) => void;
  onDelete: (taskId: string) => void;
};

const PRIORITY_OPTIONS = [
  { value: "", label: "なし" },
  { value: "high", label: "高" },
];

export const TaskDetailDrawer = ({
  task,
  open,
  goals,
  onClose,
  onUpdateField,
  onToggleStatus,
  onDelete,
}: Props) => {
  // 閉じるアニメーション中も中身を保持する
  const [cachedTask, setCachedTask] = useState<CalendarTask | null>(null);
  if (task !== null && task !== cachedTask) {
    setCachedTask(task);
  }
  const displayTask = task ?? cachedTask;

  const [title, setTitle] = useSyncedState<string>(displayTask?.title ?? "");
  const [description, setDescription] = useSyncedState<string>(displayTask?.description ?? "");

  const { state: pomodoroState, startPomodoro, stopPomodoro } = usePomodoro();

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

  if (!displayTask) return null;

  const taskId = displayTask.id;
  const isDone = displayTask.status === "done";
  const dateStr = displayTask.scheduledDate?.slice(0, 10) ?? "";
  const startHM = extractHourMinute(displayTask.scheduledStartTime);
  const endHM = extractHourMinute(displayTask.scheduledEndTime);
  const isScheduled = displayTask.scheduledStartTime !== null;

  const isPomodoroRunning =
    pomodoroState.status === POMODORO_STATUS.WORKING ||
    pomodoroState.status === POMODORO_STATUS.BREAK;
  const isPomodoroActiveForThis = isPomodoroRunning && pomodoroState.taskId === taskId;
  const isOtherPomodoroRunning = isPomodoroRunning && pomodoroState.taskId !== taskId;

  const handleStartPomodoro = (): void => {
    if (isPomodoroActiveForThis || isOtherPomodoroRunning) return;
    startPomodoro({
      id: taskId,
      title: displayTask.title,
      goalId: displayTask.goalId,
      goalColor: displayTask.goal?.color ?? null,
    });
    onClose();
  };

  const handleTitleBlur = (): void => {
    const next = title.trim();
    if (!next || next === displayTask.title) {
      setTitle(displayTask.title);
      return;
    }
    onUpdateField(taskId, { title: next });
  };

  const handleDescriptionBlur = (): void => {
    const current = displayTask.description ?? "";
    if (description === current) return;
    onUpdateField(taskId, { description: description === "" ? null : description });
  };

  const handleGoalChange = (next: string): void => {
    onUpdateField(taskId, { goalId: next === "" ? null : next });
  };

  const handlePriorityChange = (next: string): void => {
    onUpdateField(taskId, { priority: next === "high" ? "high" : null });
  };

  const handleDateChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const next = event.target.value;
    if (!next) {
      onUpdateField(taskId, {
        scheduledDate: null,
        scheduledStartTime: null,
        scheduledEndTime: null,
        estimatedPomodoros: null,
      });
      return;
    }
    onUpdateField(taskId, {
      scheduledDate: next,
      scheduledStartTime: buildLocalIso(next, startHM),
      scheduledEndTime: buildLocalIso(next, endHM),
    });
  };

  const handleStartChange = (next: string): void => {
    if (next === "") {
      onUpdateField(taskId, {
        scheduledDate: null,
        scheduledStartTime: null,
        scheduledEndTime: null,
        estimatedPomodoros: null,
      });
      return;
    }
    onUpdateField(taskId, {
      scheduledDate: dateStr,
      scheduledStartTime: buildLocalIso(dateStr, next),
      estimatedPomodoros: computeEstimatedPomodoros(next, endHM),
    });
  };

  const handleEndChange = (next: string): void => {
    if (next === "") {
      onUpdateField(taskId, { scheduledEndTime: null, estimatedPomodoros: null });
      return;
    }
    onUpdateField(taskId, {
      scheduledEndTime: buildLocalIso(dateStr, next),
      estimatedPomodoros: computeEstimatedPomodoros(startHM, next),
    });
  };

  const handleUnschedule = (): void => {
    onUpdateField(taskId, {
      scheduledDate: null,
      scheduledStartTime: null,
      scheduledEndTime: null,
      estimatedPomodoros: null,
    });
  };

  return (
    <Drawer open={open} onClose={onClose} title="タスク詳細" hideHeader>
      <div className="flex flex-col gap-5">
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

        <div className="border-border flex flex-col gap-0.5 border-y py-2">
          <DetailPropertyRow icon={<PiTargetBold className="size-3.5" />} label="ゴール">
            <Select
              value={displayTask.goalId ?? ""}
              onChange={handleGoalChange}
              options={goalOptions}
              placeholder="なし"
            />
          </DetailPropertyRow>

          <DetailPropertyRow icon={<PiCalendarBlankBold className="size-3.5" />} label="日付">
            <input
              type="date"
              value={dateStr}
              onChange={handleDateChange}
              className="bg-card hover:bg-muted focus-visible:ring-ring/50 w-full rounded-md border-none px-2 py-1.5 text-sm transition-colors outline-none focus-visible:ring-2"
            />
          </DetailPropertyRow>

          <DetailPropertyRow icon={<PiClockBold className="size-3.5" />} label="開始時刻">
            <Select
              value={startHM}
              onChange={handleStartChange}
              options={TIME_OPTIONS}
              placeholder="--:--"
            />
          </DetailPropertyRow>

          <DetailPropertyRow icon={<PiClockBold className="size-3.5" />} label="終了時刻">
            <Select
              value={endHM}
              onChange={handleEndChange}
              options={TIME_OPTIONS}
              placeholder="--:--"
            />
          </DetailPropertyRow>

          <DetailPropertyRow icon={<PiTimerBold className="size-3.5" />} label="ポモドーロ">
            <div className="px-2 py-1.5 text-sm">
              <div className="tabular-nums">
                <span className="font-semibold">{displayTask.pomodoroCount}</span>
                {displayTask.estimatedPomodoros ? (
                  <span className="text-muted-foreground"> / {displayTask.estimatedPomodoros}</span>
                ) : null}
                <span className="text-muted-foreground"> 回</span>
              </div>
              <div className="text-muted-foreground mt-0.5 text-xs tabular-nums">
                作業時間 {formatMinutes(displayTask.totalMinutes)}
              </div>
            </div>
          </DetailPropertyRow>

          <DetailPropertyRow icon={<PiFlagBold className="size-3.5" />} label="優先度">
            <Select
              value={displayTask.priority === "high" ? "high" : ""}
              onChange={handlePriorityChange}
              options={PRIORITY_OPTIONS}
              placeholder="なし"
            />
          </DetailPropertyRow>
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

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onBlur={handleDescriptionBlur}
          rows={3}
          placeholder="説明を追加..."
          className="placeholder:text-muted-foreground/40 hover:bg-muted/30 focus-visible:ring-ring/50 -mx-2 w-[calc(100%+1rem)] resize-y rounded-md border-none bg-transparent px-2 py-1.5 text-sm transition-colors outline-none focus-visible:ring-2"
        />

        <div className="border-border flex flex-col gap-2 border-t pt-4">
          {!isDone &&
            (isPomodoroActiveForThis ? (
              <button
                type="button"
                onClick={() => stopPomodoro()}
                className="bg-destructive/10 text-destructive hover:bg-destructive/20 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors"
              >
                <PiStopCircleBold className="size-4" />
                中止する
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartPomodoro}
                disabled={isOtherPomodoroRunning}
                className={cn(
                  "flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
                  isOtherPomodoroRunning
                    ? "bg-muted text-muted-foreground cursor-not-allowed"
                    : "bg-primary hover:bg-primary/90 text-white",
                )}
              >
                <PiPlayCircleFill className="size-4" />
                {isOtherPomodoroRunning ? "他タスク実行中" : "ポモドーロ開始"}
              </button>
            ))}

          <button
            type="button"
            onClick={() => {
              onToggleStatus(taskId);
              onClose();
            }}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
              isDone
                ? "bg-muted text-muted-foreground hover:bg-muted/80"
                : "bg-emerald-500 text-white hover:bg-emerald-600",
            )}
          >
            <PiCheckCircleBold className="size-4" />
            {isDone ? "未完了に戻す" : "完了にする"}
          </button>

          <button
            type="button"
            onClick={() => {
              onDelete(taskId);
              onClose();
            }}
            className="text-destructive hover:bg-destructive/10 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
          >
            <PiTrashBold className="size-3.5" />
            タスクを削除
          </button>
        </div>
      </div>
    </Drawer>
  );
};
