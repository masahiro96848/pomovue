"use client";

import { PiFlagDuotone, PiPlusBold } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";

type Props = {
  milestoneCount: number;
  onAddTask: () => void;
  onAddMilestone: () => void;
  onOpenMilestoneDrawer: () => void;
};

export const MilestoneToolbar = ({
  milestoneCount,
  onAddTask,
  onAddMilestone,
  onOpenMilestoneDrawer,
}: Props) => {
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" onClick={onAddMilestone}>
        <PiPlusBold className="size-3" />
        マイルストーンを追加
      </Button>
      <button
        onClick={onOpenMilestoneDrawer}
        aria-label="マイルストーン一覧"
        className="border-border hover:bg-muted inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
      >
        <PiFlagDuotone className="text-primary size-4" />
        <span className="text-muted-foreground">{milestoneCount}</span>
      </button>
      <Button onClick={onAddTask} className="ml-auto">
        <PiPlusBold className="size-3.5" />
        タスクを追加
      </Button>
    </div>
  );
};
