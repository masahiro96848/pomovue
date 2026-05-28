"use client";

import { GoalsSection } from "./GoalsSection";
import { InboxSection } from "./InboxSection";

import type { GoalTreeItem } from "@features/tasks/types/goal-tree";
import type { KanbanTask } from "@features/tasks/types/kanban";

type Props = {
  inboxTasks: KanbanTask[];
  goals: GoalTreeItem[];
  onTaskClick: (task: KanbanTask) => void;
};

export const SidePanel = ({ inboxTasks, goals, onTaskClick }: Props) => {
  return (
    <aside className="border-border bg-background overflow-y-auto border-l p-3">
      <InboxSection tasks={inboxTasks} onTaskClick={onTaskClick} />
      <GoalsSection goals={goals} />
    </aside>
  );
};
