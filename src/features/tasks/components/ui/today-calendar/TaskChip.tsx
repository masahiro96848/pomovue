"use client";

import { useDraggable } from "@dnd-kit/core";
import { PiDotsSixVerticalBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

export type SidebarTaskDragData = {
  kind: "schedule-from-sidebar";
  taskId: string;
  estimatedPomodoros: number | null;
};

type Props = {
  taskId: string;
  title: string;
  pomoCount?: number | null;
  highPriority?: boolean;
  estimatedPomodoros?: number | null;
  className?: string;
  onClick?: () => void;
};

export const TaskChip = ({
  taskId,
  title,
  pomoCount,
  highPriority,
  estimatedPomodoros = null,
  className,
  onClick,
}: Props) => {
  const dragData: SidebarTaskDragData = {
    kind: "schedule-from-sidebar",
    taskId,
    estimatedPomodoros,
  };

  const { setNodeRef, attributes, listeners, transform, isDragging } = useDraggable({
    id: `sidebar-task-${taskId}`,
    data: dragData,
  });

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    if (isDragging) return;
    onClick?.();
  };

  const dragStyle: React.CSSProperties = isDragging
    ? {
        transform: `translate3d(${transform?.x ?? 0}px, ${transform?.y ?? 0}px, 0)`,
        zIndex: 50,
      }
    : {};

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={handleClick}
      {...attributes}
      {...listeners}
      className={cn(
        "border-border bg-card hover:bg-muted group my-0.5 flex w-full cursor-grab items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition-colors active:cursor-grabbing",
        isDragging && "opacity-90 shadow-lg",
        className,
      )}
      style={dragStyle}
    >
      <span className="text-muted-foreground/40 group-hover:text-muted-foreground -ml-1 transition-colors">
        <PiDotsSixVerticalBold className="size-3" />
      </span>

      <span className="text-foreground min-w-0 flex-1 truncate text-[12px] font-medium">
        {title}
      </span>

      {highPriority && (
        <span className="rounded bg-red-600 px-1 py-px text-[9px] font-extrabold text-white">
          高
        </span>
      )}
      {pomoCount !== null && pomoCount !== undefined && pomoCount > 0 && (
        <span className="bg-primary inline-flex flex-shrink-0 items-center gap-0.5 rounded px-1 py-px text-[10px] font-bold text-white tabular-nums">
          🍅<span>{pomoCount}</span>
        </span>
      )}
    </button>
  );
};
