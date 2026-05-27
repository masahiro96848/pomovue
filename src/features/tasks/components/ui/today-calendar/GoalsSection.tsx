"use client";

import { PiTargetDuotone } from "react-icons/pi";

import { GoalAccordionRow } from "./GoalAccordionRow";

import type { GoalTreeItem } from "@features/tasks/types/goal-tree";

type Props = {
  goals: GoalTreeItem[];
};

export const GoalsSection = ({ goals }: Props) => {
  return (
    <div>
      <div className="text-foreground flex items-center gap-2 px-2 py-1.5 text-xs font-bold">
        <PiTargetDuotone className="size-4" />
        <span>ゴール</span>
        <span className="bg-muted text-muted-foreground ml-auto rounded-full px-2 py-px text-[10px] font-bold">
          {goals.length}
        </span>
      </div>

      {goals.length === 0 ? (
        <p className="text-muted-foreground/70 px-3 py-2 text-xs">アクティブなゴールがありません</p>
      ) : (
        goals.map((goal) => (
          <GoalAccordionRow key={goal.id} goal={goal} defaultOpen={goal.tasks.length > 0} />
        ))
      )}
    </div>
  );
};
