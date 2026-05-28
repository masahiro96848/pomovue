"use client";

import { useState } from "react";

import { Drawer } from "@shared/components/ui/Drawer";

import { DetailContent } from "./DetailContent";
import { DetailFooter } from "./DetailFooter";

import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { KanbanTask } from "../../../types/kanban";

type Props = {
  task: KanbanTask | null;
  open: boolean;
  onClose: () => void;
  goals: Goal[];
  onUpdateField: (taskId: string, partial: UpdateTaskInput) => Promise<void>;
  onToggleStatus: (taskId: string) => void;
  onDelete: (taskId: string) => void;
};

export const TaskDetailPopover = ({
  task,
  open,
  onClose,
  goals,
  onUpdateField,
  onToggleStatus,
  onDelete,
}: Props) => {
  const [cachedTask, setCachedTask] = useState<KanbanTask | null>(null);

  if (task !== null && task !== cachedTask) {
    setCachedTask(task);
  }
  const displayTask = task ?? cachedTask;

  if (!displayTask) return null;

  return (
    <Drawer open={open} onClose={onClose} title="タスク詳細" hideHeader>
      <DetailContent
        task={displayTask}
        goals={goals}
        onUpdateField={(partial) => onUpdateField(displayTask.id, partial)}
      />
      <DetailFooter
        task={displayTask}
        onClose={onClose}
        onToggleStatus={onToggleStatus}
        onDelete={onDelete}
      />
    </Drawer>
  );
};
