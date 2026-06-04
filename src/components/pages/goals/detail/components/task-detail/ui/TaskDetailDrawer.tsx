import { useState } from "react";
import {
  PiCalendarBlankBold,
  PiCheckCircleBold,
  PiFlagBold,
  PiPlayCircleFill,
  PiStopCircleBold,
  PiTrashBold,
} from "react-icons/pi";

import { Drawer } from "@shared/components/ui/Drawer";
import { Select } from "@shared/components/ui/Select";
import { useSyncedState } from "@shared/hooks/useSyncedState";
import { cn } from "@shared/lib/utils";
import { POMODORO_STATUS, usePomodoro } from "@shared/pomodoro";

import type { components } from "@external/api-client/generated/types";

type Task = components["schemas"]["Task"];
type TaskUpdate = components["schemas"]["TaskUpdate"];
type TaskStatus = components["schemas"]["TaskStatus"];

type Props = {
  task: Task | null;
  open: boolean;
  isDeleting: boolean;
  goalColor: string | null;
  onClose: () => void;
  onUpdateField: (taskId: string, partial: TaskUpdate) => void;
  onToggleStatus: (taskId: string, nextStatus: TaskStatus) => void;
  onDelete: (taskId: string) => void;
};

const PRIORITY_OPTIONS = [
  { value: "", label: "なし" },
  { value: "high", label: "高" },
];

export const TaskDetailDrawer = ({
  task,
  open,
  isDeleting,
  goalColor,
  onClose,
  onUpdateField,
  onToggleStatus,
  onDelete,
}: Props) => {
  // 閉じるアニメーション中も中身を保持する
  const [cachedTask, setCachedTask] = useState<Task | null>(null);
  if (task !== null && task !== cachedTask) {
    setCachedTask(task);
  }
  const displayTask = task ?? cachedTask;

  const [title, setTitle] = useSyncedState<string>(displayTask?.title ?? "");
  const [description, setDescription] = useSyncedState<string>(displayTask?.description ?? "");

  const { state: pomodoroState, startPomodoro, stopPomodoro } = usePomodoro();

  if (!displayTask) return null;

  const taskId = displayTask.id;
  const isDone = displayTask.status === "done";
  const dateStr = displayTask.scheduledDate?.slice(0, 10) ?? "";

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
      goalId: displayTask.goalId ?? null,
      goalColor,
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

  const handleDateChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const next = event.target.value;
    onUpdateField(taskId, { scheduledDate: next === "" ? null : next });
  };

  const handlePriorityChange = (next: string): void => {
    onUpdateField(taskId, { priority: next === "high" ? "high" : null });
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

        <div className="border-border flex flex-col gap-3 border-y py-4">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground flex w-20 shrink-0 items-center gap-1.5 text-sm font-medium">
              <PiCalendarBlankBold className="size-3.5" />
              日付
            </span>
            <input
              type="date"
              value={dateStr}
              onChange={handleDateChange}
              className="bg-card hover:bg-muted focus-visible:ring-ring/50 flex-1 rounded-md border-none px-2 py-1.5 text-sm transition-colors outline-none focus-visible:ring-2"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-muted-foreground flex w-20 shrink-0 items-center gap-1.5 text-sm font-medium">
              <PiFlagBold className="size-3.5" />
              優先度
            </span>
            <div className="flex-1">
              <Select
                value={displayTask.priority === "high" ? "high" : ""}
                onChange={handlePriorityChange}
                options={PRIORITY_OPTIONS}
                placeholder="なし"
              />
            </div>
          </div>
        </div>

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
              onToggleStatus(taskId, isDone ? "todo" : "done");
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
            disabled={isDeleting}
            onClick={() => onDelete(taskId)}
            className="text-destructive hover:bg-destructive/10 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50"
          >
            <PiTrashBold className="size-3.5" />
            タスクを削除
          </button>
        </div>
      </div>
    </Drawer>
  );
};
