"use client";

import { useState } from "react";
import { PiTrayDuotone } from "react-icons/pi";

import { TaskListCompletionTabs } from "./TaskListCompletionTabs";
import { TaskListRow } from "./TaskListRow";

import type { Task } from "../../../types/task";
import type { CompletionTab } from "./TaskListCompletionTabs";

type Props = {
  tasks: Task[];
  goalColor: string | null;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onCreateTask: () => void;
  onTaskClick?: (task: Task) => void;
};

export const TaskListSection = ({
  tasks,
  goalColor,
  onEdit,
  onDelete,
  onCreateTask,
  onTaskClick,
}: Props) => {
  const [completionTab, setCompletionTab] = useState<CompletionTab>("todo");

  if (tasks.length === 0) {
    return (
      <div className="text-muted-foreground/60 bg-muted/20 flex flex-col items-center gap-3 rounded-xl px-4 py-8 text-center text-sm">
        <PiTrayDuotone className="size-8 opacity-40" />
        <p>このゴールにタスクがありません</p>
        <button
          onClick={onCreateTask}
          className="text-primary hover:text-primary/80 text-sm font-medium transition-colors"
        >
          タスクを追加する
        </button>
      </div>
    );
  }

  const todoTasks = tasks.filter((t) => t.status !== "done");
  const doneTasks = tasks.filter((t) => t.status === "done");
  const shownTasks = completionTab === "todo" ? todoTasks : doneTasks;

  const emptyMessages: Record<CompletionTab, string> = {
    todo: "未完了のタスクはありません",
    done: "完了したタスクはありません",
  };

  return (
    <div className="flex flex-col gap-4">
      <TaskListCompletionTabs
        value={completionTab}
        onChange={setCompletionTab}
        todoCount={todoTasks.length}
        doneCount={doneTasks.length}
      />

      {shownTasks.length > 0 ? (
        <div className="flex flex-col gap-2">
          {shownTasks.map((t) => (
            <TaskListRow
              key={t.id}
              task={t}
              goalColor={goalColor}
              onEdit={onEdit}
              onDelete={onDelete}
              onTaskClick={onTaskClick}
            />
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground/60 bg-muted/20 rounded-xl px-4 py-6 text-center text-xs">
          {emptyMessages[completionTab]}
        </p>
      )}
    </div>
  );
};
