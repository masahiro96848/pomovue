"use client";

import {
  PiCheckCircleBold,
  PiNotePencilBold,
  PiPlayCircleFill,
  PiStopCircleBold,
  PiTrashBold,
} from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { POMODORO_STATUS } from "@features/pomodoroTimer/context/PomodoroContext";
import { usePomodoro } from "@features/pomodoroTimer/hooks/usePomodoro";

import { TASK_STATUS } from "../../../../constants";

import type { KanbanTask } from "../../../../types/kanban";

type Props = {
  task: KanbanTask;
  onClose: () => void;
  onEdit: () => void;
  onToggleStatus: (taskId: string) => void;
  onDelete: (taskId: string) => void;
};

export function DetailFooter({ task, onClose, onEdit, onToggleStatus, onDelete }: Props) {
  const isDone = task.status === TASK_STATUS.DONE;
  const { state, isPaused, startPomodoro, stopPomodoro } = usePomodoro();
  const isRunning =
    state.status === POMODORO_STATUS.WORKING || state.status === POMODORO_STATUS.BREAK;
  const isActiveForThis = isRunning && state.taskId === task.id;
  const isOtherTaskRunning = isRunning && state.taskId !== task.id;

  const handleStartPomodoro = () => {
    if (isActiveForThis) return;
    startPomodoro({
      id: task.id,
      title: task.title,
      goalId: task.goalId,
      goalColor: task.goal?.color ?? null,
    });
    onClose();
  };

  return (
    <div className="border-border flex flex-col gap-2 border-t px-5 py-4 sm:px-6">
      {!isDone &&
        (isActiveForThis ? (
          <button
            type="button"
            onClick={() => stopPomodoro()}
            className="bg-destructive/10 text-destructive hover:bg-destructive/20 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors"
          >
            <PiStopCircleBold className="size-4" />
            {isPaused ? "中止する" : "中止する"}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStartPomodoro}
            disabled={isOtherTaskRunning}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
              isOtherTaskRunning
                ? "bg-muted text-muted-foreground cursor-not-allowed"
                : "bg-primary hover:bg-primary/90 text-white",
            )}
          >
            <PiPlayCircleFill className="size-4" />
            {isOtherTaskRunning ? "他タスク実行中" : "ポモドーロ開始"}
          </button>
        ))}

      <button
        type="button"
        onClick={() => {
          onToggleStatus(task.id);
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
        onClick={onEdit}
        className="text-muted-foreground hover:text-foreground hover:bg-muted flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-colors"
      >
        <PiNotePencilBold className="size-4" />
        編集
      </button>

      <button
        type="button"
        onClick={() => {
          onDelete(task.id);
          onClose();
        }}
        className="text-muted-foreground hover:text-destructive flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs transition-colors"
      >
        <PiTrashBold className="size-3.5" />
        タスクを削除
      </button>
    </div>
  );
}
