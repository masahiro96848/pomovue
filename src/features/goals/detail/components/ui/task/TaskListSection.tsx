"use client";

import { useState } from "react";
import { PiTrayDuotone } from "react-icons/pi";

import { TaskListCompletionTabs } from "./TaskListCompletionTabs";
import { TaskListGroupHeader } from "./TaskListGroupHeader";
import { TaskListRow } from "./TaskListRow";

import type { Milestone } from "../../../types/milestone";
import type { Task } from "../../../types/task";
import type { CompletionTab } from "./TaskListCompletionTabs";

export type MilestoneFilter = string | null;

type Props = {
  tasks: Task[];
  milestones: Milestone[];
  milestoneFilter: MilestoneFilter;
  goalColor: string | null;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onCreateTask: () => void;
  onTaskClick?: (task: Task) => void;
};

export const TaskListSection = ({
  tasks,
  milestones,
  milestoneFilter,
  goalColor,
  onEdit,
  onDelete,
  onCreateTask,
  onTaskClick,
}: Props) => {
  const [completionTab, setCompletionTab] = useState<CompletionTab>("todo");

  // milestoneFilter: null = マイルストーンなし, string = 指定マイルストーン
  const scopeFiltered =
    milestoneFilter === null
      ? tasks.filter((t) => t.milestoneId == null)
      : tasks.filter((t) => t.milestoneId === milestoneFilter);

  const selectedMilestone =
    milestoneFilter !== null ? (milestones.find((m) => m.id === milestoneFilter) ?? null) : null;

  const groupHeader = (
    <TaskListGroupHeader milestone={selectedMilestone} count={scopeFiltered.length} />
  );

  if (scopeFiltered.length === 0) {
    const emptyMessage =
      selectedMilestone !== null
        ? "このマイルストーンにタスクがありません"
        : "マイルストーン未設定のタスクがありません";
    return (
      <div className="flex flex-col gap-3">
        {groupHeader}
        <div className="text-muted-foreground/60 bg-muted/20 flex flex-col items-center gap-3 rounded-xl px-4 py-8 text-center text-sm">
          <PiTrayDuotone className="size-8 opacity-40" />
          <p>{emptyMessage}</p>
          <button
            onClick={onCreateTask}
            className="text-primary hover:text-primary/80 text-sm font-medium transition-colors"
          >
            タスクを追加する
          </button>
        </div>
      </div>
    );
  }

  const todoTasks = scopeFiltered.filter((t) => t.status === "todo");
  const inProgressTasks = scopeFiltered.filter((t) => t.status === "in_progress");
  const doneTasks = scopeFiltered.filter((t) => t.status === "done");

  const shownTasks =
    completionTab === "todo"
      ? todoTasks
      : completionTab === "in_progress"
        ? inProgressTasks
        : doneTasks;

  const emptyMessages: Record<CompletionTab, string> = {
    todo: "未完了のタスクはありません",
    in_progress: "進行中のタスクはありません",
    done: "完了したタスクはありません",
  };

  return (
    <div className="flex flex-col gap-4">
      {groupHeader}

      <TaskListCompletionTabs
        value={completionTab}
        onChange={setCompletionTab}
        todoCount={todoTasks.length}
        inProgressCount={inProgressTasks.length}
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
