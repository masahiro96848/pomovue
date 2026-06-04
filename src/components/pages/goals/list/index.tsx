import { useMemo, useState } from "react";
import { toast } from "sonner";

import { getActivePomodoroGoalId } from "@shared/pomodoro";

import { toGoalCreateInput, toGoalUpdateInput } from "@/components/pages/goals/shared/schema";

import { useCreateGoal } from "./components/create/hooks/useCreateGoal";
import { useDeleteGoal } from "./components/delete/hooks/useDeleteGoal";
import { useGetGoals } from "./components/list/hooks/useGetGoals";
import { useUpdateGoal } from "./components/update/hooks/useUpdateGoal";
import { GoalsListTemplate } from "./template";

import type { GoalFormValues } from "@/components/pages/goals/shared/schema";
import type { components } from "@external/api-client/generated/types";
import type { FilterCounts, FilterStatus } from "./components/list/ui/GoalsFilter";

type Goal = components["schemas"]["Goal"];

export const GoalsListPage = () => {
  const { data, isPending, isError } = useGetGoals();
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();

  const [filterStatus, setFilterStatus] = useState<FilterStatus>("active");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const goals = useMemo<Goal[]>(() => data ?? [], [data]);

  const filteredGoals = useMemo<Goal[]>(
    () => (filterStatus === "all" ? goals : goals.filter((goal) => goal.status === filterStatus)),
    [goals, filterStatus],
  );

  const filterCounts = useMemo<FilterCounts>(
    () => ({
      all: goals.length,
      active: goals.filter((goal) => goal.status === "active").length,
      completed: goals.filter((goal) => goal.status === "completed").length,
      archived: goals.filter((goal) => goal.status === "archived").length,
    }),
    [goals],
  );

  const handleFilterChange = (status: FilterStatus): void => setFilterStatus(status);

  const handleCreate = (): void => {
    setEditingGoal(null);
    setIsModalOpen(true);
  };

  const handleEdit = (goal: Goal): void => {
    setEditingGoal(goal);
    setIsModalOpen(true);
  };

  const handleModalClose = (): void => {
    setIsModalOpen(false);
    setEditingGoal(null);
  };

  const handleDelete = async (goal: Goal): Promise<void> => {
    if (getActivePomodoroGoalId() === goal.id) {
      toast.error("ポモドーロ実行中のゴールは削除できません");
      return;
    }
    if (!window.confirm(`「${goal.name}」を削除しますか？`)) return;
    try {
      await deleteGoal.mutateAsync(goal.id);
      toast.success("ゴールを削除しました");
    } catch {
      toast.error("ゴールの削除に失敗しました");
    }
  };

  const handleSubmit = async (values: GoalFormValues): Promise<void> => {
    try {
      if (editingGoal) {
        await updateGoal.mutateAsync({ id: editingGoal.id, input: toGoalUpdateInput(values) });
        toast.success("ゴールを更新しました");
      } else {
        await createGoal.mutateAsync(toGoalCreateInput(values));
        toast.success("ゴールを作成しました");
      }
      handleModalClose();
    } catch {
      toast.error(editingGoal ? "ゴールの更新に失敗しました" : "ゴールの作成に失敗しました");
    }
  };

  return (
    <GoalsListTemplate
      goals={filteredGoals}
      isPending={isPending}
      isError={isError}
      filterStatus={filterStatus}
      filterCounts={filterCounts}
      isModalOpen={isModalOpen}
      editingGoal={editingGoal}
      onFilterChange={handleFilterChange}
      onCreate={handleCreate}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onSubmit={handleSubmit}
      onModalClose={handleModalClose}
    />
  );
};
