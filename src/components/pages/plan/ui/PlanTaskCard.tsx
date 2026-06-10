import { useDraggable } from "@dnd-kit/core";
import { PiClockBold, PiDotsSixVerticalBold, PiTimerBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { CSSProperties } from "react";
import type { PlanTaskDragData } from "../shared/dnd";
import type { PlanTask } from "../shared/task";

type Props = {
  task: PlanTask;
  idPrefix: string;
  // done タスクを淡色 + 取り消し線で表す（週グリッド内の完了表示用）。
  showDone?: boolean;
  // 時刻ブロック済みカード用。ドラッグを無効化し時計アイコンを表示する
  // （誤ドラッグで Today の時刻設定が剥がれる事故を防ぐ）。
  disableDrag?: boolean;
};

/**
 * 計画ボードで日へドラッグできるタスクカード。
 * 供給レール（やり残し / バックログ）と週グリッドの両方で使う。
 * ゴール色を面（背景・ボーダーのティント）で使い、色でゴールを見分けられるカレンダー風チップ。
 */
export const PlanTaskCard = ({ task, idPrefix, showDone = false, disableDrag = false }: Props) => {
  const dragData: PlanTaskDragData = {
    kind: "plan-task",
    taskId: task.id,
    fromDate: task.scheduledDate,
  };
  const { setNodeRef, attributes, listeners, transform, isDragging } = useDraggable({
    id: `${idPrefix}-${task.id}`,
    data: dragData,
    disabled: disableDrag,
  });

  const goalColor = task.goal?.color ?? null;
  const surfaceStyle: CSSProperties = goalColor
    ? {
        backgroundColor: `color-mix(in srgb, ${goalColor} 12%, var(--color-card))`,
        borderColor: `color-mix(in srgb, ${goalColor} 38%, transparent)`,
      }
    : {};

  const dragStyle: CSSProperties = {
    ...surfaceStyle,
    ...(transform
      ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 50 }
      : {}),
  };

  const isDone = showDone && task.status === "done";

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={dragStyle}
      className={cn(
        "group border-border bg-card flex w-full items-stretch gap-1 rounded-xl border py-2 pr-2 pl-1 text-left transition-all",
        disableDrag
          ? "cursor-default"
          : "cursor-grab hover:-translate-y-px hover:shadow-md active:cursor-grabbing",
        isDragging && "rotate-1 opacity-60 shadow-xl",
        isDone && "opacity-55",
      )}
    >
      {!disableDrag && (
        <PiDotsSixVerticalBold className="text-foreground/20 group-hover:text-foreground/50 size-3.5 flex-shrink-0 self-center transition-colors" />
      )}
      <div className={cn("flex min-w-0 flex-1 flex-col gap-1", disableDrag && "pl-1.5")}>
        <div className="flex items-start gap-1.5">
          {task.priority === "high" && (
            <span className="mt-px flex-shrink-0 rounded bg-red-600 px-1 py-px text-[9px] font-extrabold text-white">
              高
            </span>
          )}
          <span
            className={cn(
              "text-foreground min-w-0 flex-1 text-xs leading-snug font-bold",
              isDone && "text-muted-foreground line-through",
            )}
          >
            {task.title}
          </span>
          {disableDrag && (
            <PiClockBold
              className="text-muted-foreground mt-px size-3 flex-shrink-0"
              title="Today で時刻設定済み（ここでは移動できません）"
            />
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {task.goal && (
            <span className="text-foreground/60 flex min-w-0 items-center gap-1 text-[10px] font-semibold">
              <span
                className="inline-block size-1.5 flex-shrink-0 rounded-full"
                style={{ backgroundColor: goalColor ?? "var(--color-muted-foreground)" }}
              />
              <span className="truncate">{task.goal.name}</span>
            </span>
          )}
          {task.estimatedPomodoros !== null && (
            <span className="border-border/60 bg-background/70 text-foreground/70 ml-auto flex flex-shrink-0 items-center gap-0.5 rounded-full border px-1.5 py-px text-[10px] font-bold tabular-nums">
              <PiTimerBold className="size-2.5" />
              {task.estimatedPomodoros}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
