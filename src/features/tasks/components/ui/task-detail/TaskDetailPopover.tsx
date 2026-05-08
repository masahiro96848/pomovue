"use client";

import { useState } from "react";

import { Drawer } from "@shared/components/ui/Drawer";

import { DetailContent } from "./DetailContent";
import { DetailFooter } from "./DetailFooter";

import type { KanbanTask } from "../../../types/kanban";

type Props = {
  task: KanbanTask | null;
  open: boolean;
  onClose: () => void;
  onEdit: () => void;
  onToggleStatus: (taskId: string) => void;
  onDelete: (taskId: string) => void;
};

export const TaskDetailPopover = ({
  task,
  open,
  onClose,
  onEdit,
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
    <Drawer open={open} onClose={onClose} title="タスク詳細">
      <DetailContent task={displayTask} />
      <DetailFooter
        task={displayTask}
        onClose={onClose}
        onEdit={onEdit}
        onToggleStatus={onToggleStatus}
        onDelete={onDelete}
      />
    </Drawer>
  );
};
