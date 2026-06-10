import { useDraggable } from "@dnd-kit/core";
import { PiClockBold } from "react-icons/pi";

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

  const dragStyle: CSSProperties = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 50 }
    : {};

  const isDone = showDone && task.status === "done";

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={dragStyle}
      className={cn(
        "border-border bg-card flex w-full flex-col gap-1 rounded-lg border px-2.5 py-1.5 text-left transition-colors",
        disableDrag
          ? "cursor-default"
          : "hover:border-primary/50 hover:bg-muted/40 cursor-grab active:cursor-grabbing",
        isDragging && "opacity-50 shadow-lg",
        isDone && "opacity-60",
      )}
    >
      <div className="flex items-center gap-1.5">
        {task.priority === "high" && (
          <span className="flex-shrink-0 rounded bg-red-600 px-1 py-px text-[9px] font-extrabold text-white">
            高
          </span>
        )}
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-xs font-semibold",
            isDone && "text-muted-foreground line-through",
          )}
        >
          {task.title}
        </span>
        {disableDrag && (
          <PiClockBold
            className="text-muted-foreground size-3 flex-shrink-0"
            title="Today で時刻設定済み（ここでは移動できません）"
          />
        )}
        {task.estimatedPomodoros !== null && (
          <span className="text-muted-foreground flex-shrink-0 text-[10px] font-semibold tabular-nums">
            {task.estimatedPomodoros}🍅
          </span>
        )}
      </div>
      {task.goal && (
        <span className="text-muted-foreground flex items-center gap-1 text-[10px]">
          <span
            className="inline-block size-1.5 flex-shrink-0 rounded-full"
            style={{ backgroundColor: task.goal.color ?? "var(--color-muted-foreground)" }}
          />
          <span className="truncate">{task.goal.name}</span>
        </span>
      )}
    </div>
  );
};
