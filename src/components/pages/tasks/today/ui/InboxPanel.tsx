import { useDraggable } from "@dnd-kit/core";
import { PiPlusBold, PiTrayBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { CSSProperties } from "react";
import type { CalendarTask } from "../../shared/types";

type Props = {
  tasks: CalendarTask[];
  idPrefix: string;
  onTaskClick: (task: CalendarTask) => void;
  onAddTask: () => void;
};

export type InboxTaskDragData = {
  kind: "inbox";
  taskId: string;
  estimatedPomodoros: number | null;
};

export const InboxTaskCard = ({
  task,
  idPrefix,
  onClick,
}: {
  task: CalendarTask;
  idPrefix: string;
  onClick: (task: CalendarTask) => void;
}) => {
  const dragData: InboxTaskDragData = {
    kind: "inbox",
    taskId: task.id,
    estimatedPomodoros: task.estimatedPomodoros,
  };
  const { setNodeRef, attributes, listeners, transform, isDragging } = useDraggable({
    id: `${idPrefix}-${task.id}`,
    data: dragData,
  });

  const dragStyle: CSSProperties = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 50 }
    : {};

  const handleClick = (): void => {
    if (isDragging) return;
    onClick(task);
  };

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={handleClick}
      {...attributes}
      {...listeners}
      style={dragStyle}
      className={cn(
        "border-border bg-card hover:border-primary/50 hover:bg-muted/40 flex w-full cursor-grab flex-col gap-1 rounded-lg border px-3 py-2 text-left transition-colors active:cursor-grabbing",
        isDragging && "opacity-50 shadow-lg",
      )}
    >
      <div className="flex items-center gap-1.5">
        {task.priority === "high" && (
          <span className="flex-shrink-0 rounded bg-red-600 px-1 py-px text-[9px] font-extrabold text-white">
            高
          </span>
        )}
        <span className={cn("min-w-0 flex-1 truncate text-sm font-semibold")}>{task.title}</span>
      </div>
      {task.goal && (
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <span
            className="inline-block size-2 flex-shrink-0 rounded-full"
            style={{ backgroundColor: task.goal.color ?? "var(--color-muted-foreground)" }}
          />
          {task.goal.name}
        </span>
      )}
    </button>
  );
};

export const InboxPanel = ({ tasks, idPrefix, onTaskClick, onAddTask }: Props) => {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <PiTrayBold className="text-muted-foreground size-4" />
          <h2 className="text-sm font-bold">インボックス</h2>
          <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums">
            {tasks.length}
          </span>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-2">
        {tasks.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-xs">
            未スケジュールのタスクはありません
          </p>
        ) : (
          tasks.map((task) => (
            <InboxTaskCard key={task.id} task={task} idPrefix={idPrefix} onClick={onTaskClick} />
          ))
        )}
      </div>

      <div className="border-border border-t p-3">
        <button
          type="button"
          onClick={onAddTask}
          className="text-muted-foreground hover:text-foreground hover:bg-muted flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
        >
          <PiPlusBold className="size-3.5" />
          タスクを追加
        </button>
      </div>
    </div>
  );
};
