"use client";

import Link from "next/link";
import { PiArrowLeft } from "react-icons/pi";

import { PageLoading } from "@shared/components/shared/PageLoading";

import { GoalFormModal } from "../ui/goal/GoalFormModal";
import { GoalDetailHeader } from "../ui/header/GoalDetailHeader";
import { TaskDetailDrawer } from "../ui/task/TaskDetailDrawer";
import { TaskFormModal } from "../ui/task/TaskFormModal";
import { TaskListSection } from "../ui/task/TaskListSection";
import { WeeklyTrendChart } from "../ui/trend/WeeklyTrendChart";

import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { UpdateTaskInput } from "@external/dto/task/task.dto";
import type { Goal, GoalStatus } from "../../types/goal";
import type { GoalDetailStats } from "../../types/goal-stats";
import type { Task, TaskStatus } from "../../types/task";

type Props = {
  goalId: string;
  goal: Goal | null;
  tasks: Task[];
  stats: GoalDetailStats;
  isLoading: boolean;

  isGoalModalOpen: boolean;
  isTaskModalOpen: boolean;
  editingTask: Task | null;
  selectedTask: Task | null;

  onOpenGoalModal: () => void;
  onCloseGoalModal: () => void;
  onOpenTaskModal: () => void;
  onCloseTaskModal: () => void;
  onSetEditingTask: (t: Task | null) => void;
  onSetSelectedTask: (t: Task | null) => void;

  onDeleteGoal: () => void;
  onUpdateGoal: (data: UpdateGoalInput) => Promise<void>;
  onChangeGoalStatus: (status: GoalStatus) => void;
  onCreateTask: (data: UpdateTaskInput) => Promise<void>;
  onUpdateTask: (data: UpdateTaskInput) => Promise<void>;
  onDeleteTask: (task: Task) => void;
  onChangeTaskStatus: (task: Task, status: TaskStatus) => void;
};

export const GoalDetailPresenter = ({
  goalId,
  goal,
  tasks,
  stats,
  isLoading,
  isGoalModalOpen,
  isTaskModalOpen,
  editingTask,
  selectedTask,
  onOpenGoalModal,
  onCloseGoalModal,
  onOpenTaskModal,
  onCloseTaskModal,
  onSetEditingTask,
  onSetSelectedTask,
  onDeleteGoal,
  onUpdateGoal,
  onChangeGoalStatus,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onChangeTaskStatus,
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
        <GoalDetailHeader
          goal={goal}
          stats={stats}
          onEdit={onOpenGoalModal}
          onDelete={onDeleteGoal}
          onChangeStatus={onChangeGoalStatus}
        />

        <WeeklyTrendChart weeks={stats.weeklyTrend} color={goal.color} />

        <TaskListSection
          tasks={tasks}
          goalColor={goal.color}
          onEdit={onSetEditingTask}
          onDelete={onDeleteTask}
          onCreateTask={onOpenTaskModal}
          onTaskClick={onSetSelectedTask}
        />
      </div>

      <GoalFormModal
        open={isGoalModalOpen}
        onClose={onCloseGoalModal}
        onSubmit={onUpdateGoal}
        goal={goal}
      />

      <TaskFormModal
        open={isTaskModalOpen}
        onClose={onCloseTaskModal}
        onSubmit={onCreateTask}
        goalId={goalId}
      />

      <TaskFormModal
        open={!!editingTask}
        onClose={() => onSetEditingTask(null)}
        onSubmit={onUpdateTask}
        goalId={goalId}
        task={editingTask}
      />

      <TaskDetailDrawer
        open={!!selectedTask}
        onClose={() => onSetSelectedTask(null)}
        task={selectedTask}
        onEdit={(t) => {
          onSetSelectedTask(null);
          onSetEditingTask(t);
        }}
        onDelete={(t) => {
          onSetSelectedTask(null);
          onDeleteTask(t);
        }}
        onChangeStatus={onChangeTaskStatus}
      />
    </div>
  );
};

const BackLink = () => (
  <Link
    href="/goals"
    className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
  >
    <PiArrowLeft className="size-4" />
    ゴール一覧
  </Link>
);
