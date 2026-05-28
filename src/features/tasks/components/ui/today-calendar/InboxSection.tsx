"use client";

import { PiTrayDuotone } from "react-icons/pi";

import { TaskChip } from "./TaskChip";

import type { KanbanTask } from "@features/tasks/types/kanban";

type Props = {
  tasks: KanbanTask[];
  onTaskClick: (task: KanbanTask) => void;
};

export const InboxSection = ({ tasks, onTaskClick }: Props) => {
  return (
    <div className="mb-3.5">
      <div className="bg-background text-foreground sticky top-0 z-10 flex items-center gap-2 px-2 py-1.5 text-xs font-bold">
        <PiTrayDuotone className="text-muted-foreground size-4" />
        <span>Inbox</span>
        <span className="bg-muted text-muted-foreground ml-auto rounded-full px-2 py-px text-[10px] font-bold">
          {tasks.length}
        </span>
      </div>

      {tasks.length === 0 ? (
        <p className="text-muted-foreground/70 px-3 py-2 text-xs">未割り当てのタスクはありません</p>
      ) : (
        <div className="space-y-0.5">
          {tasks.map((task) => (
            <TaskChip
              key={task.id}
              taskId={task.id}
              title={task.title}
              pomoCount={task.estimatedPomodoros}
              highPriority={task.priority === "high"}
              estimatedPomodoros={task.estimatedPomodoros}
              onClick={() => onTaskClick(task)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
