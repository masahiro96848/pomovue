"use client";

import { useCallback, useState } from "react";
import { PiCaretRightBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { TaskChip } from "./TaskChip";

import type { GoalTreeItem } from "@features/tasks/types/goal-tree";

type Props = {
  goal: GoalTreeItem;
  defaultOpen?: boolean;
};

export const GoalAccordionRow = ({ goal, defaultOpen = false }: Props) => {
  const [open, setOpen] = useState<boolean>(defaultOpen);

  const handleToggle = useCallback((): void => {
    setOpen((prev) => !prev);
  }, []);

  const taskCount = goal.tasks.length;

  return (
    <div className="mb-1">
      <button
        type="button"
        onClick={handleToggle}
        className="hover:bg-muted flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors"
      >
        <span
          className="size-2.5 flex-shrink-0 rounded-full"
          style={{ backgroundColor: goal.color ?? "#6b7280" }}
        />
        <span className="text-foreground min-w-0 flex-1 truncate text-left text-[13px] font-bold">
          {goal.name}
        </span>
        <span className="bg-muted text-muted-foreground rounded-full px-2 py-px text-[10px] font-bold tabular-nums">
          {taskCount}
        </span>
        <PiCaretRightBold
          className={cn("text-muted-foreground size-3 transition-transform", open && "rotate-90")}
        />
      </button>

      {open && taskCount > 0 && (
        <div className="mt-0.5 ml-5 space-y-0.5">
          {goal.tasks.map((task) => (
            <TaskChip
              key={task.id}
              taskId={task.id}
              title={task.title}
              highPriority={task.priority === "high"}
              estimatedPomodoros={null}
            />
          ))}
        </div>
      )}

      {open && taskCount === 0 && (
        <p className="text-muted-foreground/70 ml-5 px-2 py-1 text-[11px]">未完了タスクなし</p>
      )}
    </div>
  );
};
