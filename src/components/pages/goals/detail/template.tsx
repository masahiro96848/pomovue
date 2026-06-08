import { memo } from "react";

import { GoalFormModal } from "@/components/pages/goals/shared/components/GoalFormModal";

import { TaskFormModal } from "./components/create-task/ui/TaskFormModal";
import { GoalDetailPresenter } from "./components/detail/presenter";
import { TaskDetailDrawer } from "./components/task-detail/ui/TaskDetailDrawer";

import type { GoalFormValues } from "@/components/pages/goals/shared/schema";
import type { components } from "@external/api-client/generated/types";
import type { GoalTaskFormResult } from "./components/create-task/ui/TaskFormModal";

type Goal = components["schemas"]["Goal"];
type Task = components["schemas"]["Task"];
type TaskUpdate = components["schemas"]["TaskUpdate"];
type TaskStatus = components["schemas"]["TaskStatus"];

type Props = {
  goal: Goal | undefined;
  isPending: boolean;
  isError: boolean;
  tasks: Task[];
  isTasksPending: boolean;
  isTasksError: boolean;
  isModalOpen: boolean;
  isTaskModalOpen: boolean;
  isTaskSubmitting: boolean;
  selectedTask: Task | null;
  isTaskDrawerOpen: boolean;
  isTaskDeleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onAddTask: () => void;
  onSubmit: (values: GoalFormValues) => Promise<void>;
  onModalClose: () => void;
  onTaskSubmit: (result: GoalTaskFormResult) => void;
  onTaskModalClose: () => void;
  onSelectTask: (task: Task) => void;
  onTaskDrawerClose: () => void;
  onUpdateTaskField: (taskId: string, partial: TaskUpdate) => void;
  onToggleTaskStatus: (taskId: string, nextStatus: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
};

export const GoalDetailTemplate = memo(
  ({
    goal,
    isPending,
    isError,
    tasks,
    isTasksPending,
    isTasksError,
    isModalOpen,
    isTaskModalOpen,
    isTaskSubmitting,
    selectedTask,
    isTaskDrawerOpen,
    isTaskDeleting,
    onEdit,
    onDelete,
    onAddTask,
    onSubmit,
    onModalClose,
    onTaskSubmit,
    onTaskModalClose,
    onSelectTask,
    onTaskDrawerClose,
    onUpdateTaskField,
    onToggleTaskStatus,
    onDeleteTask,
  }: Props) => (
    <>
      <GoalDetailPresenter
        goal={goal}
        isPending={isPending}
        isError={isError}
        tasks={tasks}
        isTasksPending={isTasksPending}
        isTasksError={isTasksError}
        onEdit={onEdit}
        onDelete={onDelete}
        onAddTask={onAddTask}
        onSelectTask={onSelectTask}
      />

      <GoalFormModal open={isModalOpen} onClose={onModalClose} onSubmit={onSubmit} goal={goal} />

      <TaskFormModal
        open={isTaskModalOpen}
        isSubmitting={isTaskSubmitting}
        onClose={onTaskModalClose}
        onSubmit={onTaskSubmit}
      />

      <TaskDetailDrawer
        task={selectedTask}
        open={isTaskDrawerOpen}
        isDeleting={isTaskDeleting}
        goalColor={goal?.color ?? null}
        onClose={onTaskDrawerClose}
        onUpdateField={onUpdateTaskField}
        onToggleStatus={onToggleTaskStatus}
        onDelete={onDeleteTask}
      />
    </>
  ),
);

GoalDetailTemplate.displayName = "GoalDetailTemplate";
