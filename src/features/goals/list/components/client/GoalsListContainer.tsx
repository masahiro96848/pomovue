"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { getActivePomodoroGoalId } from "@features/pomodoro-timer/lib/pomodoro-storage";
import { showErrorToast } from "@lib/api-client";

import { useCreateGoal } from "../../hooks/mutation/useCreateGoal";
import { useDeleteGoal } from "../../hooks/mutation/useDeleteGoal";
import { useUpdateGoal } from "../../hooks/mutation/useUpdateGoal";
import { useGetGoalsWithStats } from "../../hooks/query/useGetGoals";
import { GoalsListPresenter } from "./GoalsListPresenter";

import type { CreateGoalInput, UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { Goal, GoalWithStats } from "../../types/goal";
import type { FilterStatus } from "../ui/goal-filter/GoalsFilter";

export const GoalsListContainer = () => {
  const router = useRouter();
  const { data, isLoading, refetch } = useGetGoalsWithStats();
  const { execute: createGoal } = useCreateGoal();
  const { execute: updateGoal } = useUpdateGoal();
  const { execute: deleteGoal } = useDeleteGoal();

  const [filterStatus, setFilterStatus] = useState<FilterStatus>("active");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const counts = useMemo(() => {
    const active = data.filter((g) => g.status === "active").length;
    const completed = data.filter((g) => g.status === "completed").length;
    return { active, completed };
  }, [data]);

  const filtered = useMemo<GoalWithStats[]>(() => {
    if (filterStatus === "all") return data;
    return data.filter((g) => g.status === filterStatus);
  }, [data, filterStatus]);

  const filterCounts = useMemo(() => {
    const archived = data.filter((g) => g.status === "archived").length;
    return { all: data.length, active: counts.active, completed: counts.completed, archived };
  }, [data, counts]);

  const handleCreate = (): void => {
    setEditingGoal(null);
    setIsModalOpen(true);
  };

  const handleEdit = (goal: Goal): void => {
    setEditingGoal(goal);
    setIsModalOpen(true);
  };

  const handleDelete = async (goal: Goal) => {
    if (getActivePomodoroGoalId() === goal.id) {
      toast.error("ポモドーロ実行中のゴールは削除できません");
      return;
    }
    if (!window.confirm(`「${goal.name}」を削除しますか？`)) return;
    try {
      await deleteGoal(goal.id);
      toast.success("ゴールを削除しました");
      refetch();
    } catch (e: unknown) {
      showErrorToast(e, "ゴールの削除に失敗しました");
    }
  };

  const handleSubmit = async (formData: UpdateGoalInput): Promise<void> => {
    try {
      if (editingGoal) {
        await updateGoal(editingGoal.id, formData);
        toast.success("ゴールを更新しました");
        setIsModalOpen(false);
        refetch();
      } else {
        const goalId = await createGoal(formData as CreateGoalInput);
        toast.success("ゴールを作成しました");
        setIsModalOpen(false);
        router.push(`/goals/${goalId}`);
      }
    } catch (e: unknown) {
      showErrorToast(e, "ゴールの保存に失敗しました");
    }
  };

  return (
    <GoalsListPresenter
      goals={filtered}
      isLoading={isLoading}
      counts={counts}
      filterStatus={filterStatus}
      filterCounts={filterCounts}
      isModalOpen={isModalOpen}
      editingGoal={editingGoal}
      onFilterChange={setFilterStatus}
      onCreate={handleCreate}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onSubmit={handleSubmit}
      onModalClose={() => setIsModalOpen(false)}
    />
  );
};
