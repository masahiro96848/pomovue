"use client";

import { PiFlagBold } from "react-icons/pi";

import { DrawerTaskRow } from "./DrawerTaskRow";

import type { GoalTreeMilestone } from "../../../types/goal-tree";

type Props = {
  milestone: GoalTreeMilestone;
  onAddToWeek: (taskId: string, dateStr: string) => void;
};

const formatPeriod = (startDate: string | null, endDate: string | null): string => {
  const fmt = (d: string): string => {
    const date = new Date(d + "T00:00:00");
    return `${date.getMonth() + 1}/${date.getDate()}`;
  };

  if (startDate && endDate) return `${fmt(startDate)}~${fmt(endDate)}`;
  if (endDate) return `~${fmt(endDate)}`;
  if (startDate) return `${fmt(startDate)}~`;
  return "";
};

export const MilestoneSection = ({ milestone, onAddToWeek }: Props) => {
  const period = formatPeriod(milestone.startDate, milestone.endDate);

  return (
    <div className="mb-3">
      <div className="inline-flex items-center gap-1.5 rounded-md bg-orange-500/25 px-2.5 py-1">
        <PiFlagBold className="text-foreground size-3.5" />
        <span className="text-foreground text-xs font-medium">
          {milestone.title}
          {period && <span className="ml-1">({period})</span>}
        </span>
      </div>

      <div className="border-border/50 ml-2 border-l pl-3">
        {milestone.tasks.map((task) => (
          <DrawerTaskRow key={task.id} task={task} onAddToWeek={onAddToWeek} />
        ))}
        {milestone.tasks.length === 0 && (
          <div className="text-muted-foreground px-2 py-2 text-xs">タスクなし</div>
        )}
      </div>
    </div>
  );
};
