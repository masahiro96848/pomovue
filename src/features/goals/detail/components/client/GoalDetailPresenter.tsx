"use client";

import { TaskDetailPopover } from "@features/tasks/components/ui/task-detail/TaskDetailPopover";
import { TaskFormModal } from "@features/tasks/components/ui/task-form/TaskFormModal";
import { PageLoading } from "@shared/components/shared/PageLoading";

import { BackLink } from "../ui/back-link/BackLink";
import { GoalDetailDrawer } from "../ui/goal/GoalDetailDrawer";
import { GoalFormModal } from "../ui/goal/GoalFormModal";
import { GoalDetailHeader } from "../ui/header/GoalDetailHeader";
import { TaskListSection } from "../ui/task/TaskListSection";
import { WeeklyTrendChart } from "../ui/trend/WeeklyTrendChart";

import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal as ListGoal } from "@features/goals/list/types/goal";
import type { KanbanTask } from "@features/tasks/types/kanban";
import type { Goal, GoalStatus } from "../../types/goal";
import type { GoalDetailStats } from "../../types/goal-stats";

type Props = {
  goal: Goal | null;
  tasks: KanbanTask[];
  stats: GoalDetailStats;
  goalsForForm: ListGoal[];
  isLoading: boolean;

  isGoalDrawerOpen: boolean;
  isGoalModalOpen: boolean;
  isTaskModalOpen: boolean;
  selectedTask: KanbanTask | null;

  onOpenGoalDrawer: () => void;
  onCloseGoalDrawer: () => void;
  onOpenGoalModal: () => void;
  onCloseGoalModal: () => void;
  onOpenTaskModal: () => void;
  onCloseTaskModal: () => void;
  onSetSelectedTask: (t: KanbanTask | null) => void;

  onDeleteGoal: () => void;
  onUpdateGoal: (data: UpdateGoalInput) => Promise<void>;
  onChangeGoalStatus: (status: GoalStatus) => void;
  onCreateTask: (data: UpdateTaskInput) => Promise<void>;
  onUpdateField: (taskId: string, partial: UpdateTaskInput) => Promise<void>;
  onDeleteTaskById: (taskId: string) => void;
  onToggleTaskStatus: (taskId: string) => void;
};

export const GoalDetailPresenter = ({
  goal,
  tasks,
  stats,
  goalsForForm,
  isLoading,
  isGoalDrawerOpen,
  isGoalModalOpen,
  isTaskModalOpen,
  selectedTask,
  onOpenGoalDrawer,
  onCloseGoalDrawer,
  onOpenGoalModal,
  onCloseGoalModal,
  onOpenTaskModal,
  onCloseTaskModal,
  onSetSelectedTask,
  onDeleteGoal,
  onUpdateGoal,
  onChangeGoalStatus,
  onCreateTask,
  onUpdateField,
  onDeleteTaskById,
  onToggleTaskStatus,
}: Props) => {
  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <PageLoading />
      </div>
    );
  }

  if (!goal) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <BackLink />
        <div className="text-muted-foreground py-12 text-center text-sm">
          ゴールが見つかりません
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <BackLink />

      <div className="flex flex-col gap-6">
        <GoalDetailHeader goal={goal} stats={stats} onOpenDrawer={onOpenGoalDrawer} />

        <WeeklyTrendChart weeks={stats.weeklyTrend} color={goal.color} />

        <TaskListSection
          tasks={tasks}
          goalColor={goal.color}
          onCreateTask={onOpenTaskModal}
          onTaskClick={onSetSelectedTask}
        />
      </div>

      <GoalDetailDrawer
        goal={goal}
        open={isGoalDrawerOpen}
        onClose={onCloseGoalDrawer}
        onEdit={() => {
          onCloseGoalDrawer();
          onOpenGoalModal();
        }}
        onDelete={() => {
          onCloseGoalDrawer();
          onDeleteGoal();
        }}
        onChangeStatus={(_g, status) => onChangeGoalStatus(status)}
      />

      <GoalFormModal
        open={isGoalModalOpen}
        onClose={onCloseGoalModal}
        onSubmit={onUpdateGoal}
        goal={goal}
      />

      <TaskFormModal
        open={isTaskModalOpen}
        onClose={onCloseTaskModal}
        onSubmit={async (data) => {
          await onCreateTask(data);
        }}
        goals={[]}
      />

      <TaskDetailPopover
        open={!!selectedTask}
        onClose={() => onSetSelectedTask(null)}
        task={selectedTask}
        goals={goalsForForm}
        onUpdateField={onUpdateField}
        onToggleStatus={onToggleTaskStatus}
        onDelete={onDeleteTaskById}
      />
    </div>
  );
};
