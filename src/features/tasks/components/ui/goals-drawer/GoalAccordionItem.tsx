"use client";

import { useCallback, useState } from "react";
import { PiCaretRightBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { DrawerTaskRow } from "./DrawerTaskRow";
import { MilestoneSection } from "./MilestoneSection";

import type { GoalTreeItem } from "../../../types/goal-tree";

type Props = {
  goal: GoalTreeItem;
  onAddToWeek: (taskId: string, dateStr: string) => void;
};

const formatDateRange = (startDate: string | null, endDate: string | null): string => {
  const fmt = (d: string): string => {
    const date = new Date(d + "T00:00:00");
    return `${date.getMonth() + 1}/${date.getDate()}`;
  };

  if (startDate && endDate) return `${fmt(startDate)}~${fmt(endDate)}`;
  if (endDate) return `~${fmt(endDate)}`;
  if (startDate) return `${fmt(startDate)}~`;
  return "";
};

const getTotalTaskCount = (goal: GoalTreeItem): number => {
  const milestoneTasks = goal.milestones.reduce((sum, ms) => sum + ms.tasks.length, 0);
  return milestoneTasks + goal.unassignedTasks.length;
};

export const GoalAccordionItem = ({ goal, onAddToWeek }: Props) => {
  const [expanded, setExpanded] = useState<boolean>(false);
  const totalTasks = getTotalTaskCount(goal);

  const handleToggle = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={handleToggle}
        className="hover:bg-muted/50 flex w-full items-center gap-3 rounded-xl px-3 py-3 transition-colors"
      >
        <div
          className="h-10 w-1 flex-shrink-0 rounded-sm"
          style={{ backgroundColor: goal.color ?? "#6b7280" }}
        />
        <div className="flex-1 text-left">
          <div className="text-foreground text-sm font-semibold">{goal.name}</div>
          {(goal.startDate || goal.endDate) && (
            <div className="text-muted-foreground mt-0.5 text-xs">
              {formatDateRange(goal.startDate, goal.endDate)}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!expanded && totalTasks > 0 && (
            <span className="text-muted-foreground text-xs">{totalTasks} tasks</span>
          )}
          <PiCaretRightBold
            className={cn(
              "text-muted-foreground size-3.5 transition-transform",
              expanded && "rotate-90",
            )}
          />
        </div>
      </button>

      {expanded && (
        <div className="mt-1 pl-7">
          {goal.milestones.map((ms) => (
            <MilestoneSection key={ms.id} milestone={ms} onAddToWeek={onAddToWeek} />
          ))}

          {goal.unassignedTasks.length > 0 && (
            <div className="mb-3">
              {goal.milestones.length > 0 && (
                <div className="flex items-center gap-2 px-3 py-1.5">
                  <span className="text-muted-foreground text-xs font-medium">
                    マイルストーン未設定
                  </span>
                </div>
              )}
              <div className="border-border/50 ml-2 border-l pl-3">
                {goal.unassignedTasks.map((task) => (
                  <DrawerTaskRow key={task.id} task={task} onAddToWeek={onAddToWeek} />
                ))}
              </div>
            </div>
          )}

          {totalTasks === 0 && (
            <div className="text-muted-foreground px-3 py-2 text-xs">未完了タスクなし</div>
          )}
        </div>
      )}
    </div>
  );
};
