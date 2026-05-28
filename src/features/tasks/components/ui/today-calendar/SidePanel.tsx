"use client";

import { useDroppable } from "@dnd-kit/core";

import { cn } from "@shared/lib/utils";

import { GoalsSection } from "./GoalsSection";
import { InboxSection } from "./InboxSection";

import type { GoalTreeItem } from "@features/tasks/types/goal-tree";
import type { KanbanTask } from "@features/tasks/types/kanban";

export const SIDEPANEL_DROPPABLE_ID = "sidepanel-unschedule";

export type SidePanelDroppableData = {
  kind: "sidepanel";
};

type Props = {
  inboxTasks: KanbanTask[];
  goals: GoalTreeItem[];
  onTaskClick: (task: KanbanTask) => void;
};

export const SidePanel = ({ inboxTasks, goals, onTaskClick }: Props) => {
  const droppableData: SidePanelDroppableData = { kind: "sidepanel" };
  const { setNodeRef, isOver } = useDroppable({
    id: SIDEPANEL_DROPPABLE_ID,
    data: droppableData,
  });

  return (
    <aside
      ref={setNodeRef}
      className={cn(
        "border-border bg-background overflow-y-auto border-l p-3 transition-colors",
        isOver && "bg-primary/5 ring-primary/30 ring-2 ring-inset",
      )}
    >
      <InboxSection tasks={inboxTasks} onTaskClick={onTaskClick} />
      <GoalsSection goals={goals} />
    </aside>
  );
};
