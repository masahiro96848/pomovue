"use client";

import { PiPlusBold } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";
import { Label } from "@shared/components/ui/Label";

import type { MilestoneFilter } from "./TaskListSection";
import type { Milestone } from "../../../types/milestone";

type Props = {
  milestones: Milestone[];
  milestoneFilter: MilestoneFilter;
  onMilestoneFilterChange: (value: MilestoneFilter) => void;
  onAddTask: () => void;
  onAddMilestone: () => void;
};

export function MilestoneToolbar({
  milestones,
  milestoneFilter,
  onMilestoneFilterChange,
  onAddTask,
  onAddMilestone,
}: Props) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <Label htmlFor="milestone-filter" className="text-muted-foreground mb-1.5 block text-xs">
            マイルストーン
          </Label>
          <select
            id="milestone-filter"
            value={milestoneFilter ?? "__none__"}
            onChange={(e) => {
              const v = e.target.value;
              onMilestoneFilterChange(v === "__none__" ? null : v);
            }}
            className="border-input bg-muted/40 focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm transition-colors outline-none focus-visible:ring-2"
          >
            <option value="__none__">マイルストーンなし</option>
            {milestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.status === "closed" ? `✓ ${m.title}` : m.title}
              </option>
            ))}
          </select>
        </div>
        <Button variant="outline" size="sm" onClick={onAddMilestone}>
          <PiPlusBold className="size-3" />
          マイルストーン
        </Button>
      </div>
      <Button onClick={onAddTask}>
        <PiPlusBold className="size-3.5" />
        タスクを追加
      </Button>
    </div>
  );
}
