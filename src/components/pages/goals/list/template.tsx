import { memo } from "react";

import { GoalFormModal } from "@/components/pages/goals/shared/components/GoalFormModal";

import { GoalsListPresenter } from "./components/list/presenter";

import type { GoalFormValues } from "@/components/pages/goals/shared/schema";
import type { components } from "@external/api-client/generated/types";
import type { FilterCounts, FilterStatus } from "./components/list/ui/GoalsFilter";

type Goal = components["schemas"]["Goal"];

type Props = {
  goals: Goal[];
  isPending: boolean;
  isError: boolean;
  filterStatus: FilterStatus;
  filterCounts: FilterCounts;
  isModalOpen: boolean;
  editingGoal: Goal | null;
  onFilterChange: (status: FilterStatus) => void;
  onCreate: () => void;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
  onSubmit: (values: GoalFormValues) => Promise<void>;
  onModalClose: () => void;
};

export const GoalsListTemplate = memo(
  ({
    goals,
    isPending,
    isError,
    filterStatus,
    filterCounts,
    isModalOpen,
    editingGoal,
    onFilterChange,
    onCreate,
    onEdit,
    onDelete,
    onSubmit,
    onModalClose,
  }: Props) => (
    <>
      <GoalsListPresenter
        goals={goals}
        isPending={isPending}
        isError={isError}
        filterStatus={filterStatus}
        filterCounts={filterCounts}
        onFilterChange={onFilterChange}
        onCreate={onCreate}
        onEdit={onEdit}
        onDelete={onDelete}
      />

      <GoalFormModal
        open={isModalOpen}
        onClose={onModalClose}
        onSubmit={onSubmit}
        goal={editingGoal}
      />
    </>
  ),
);

GoalsListTemplate.displayName = "GoalsListTemplate";
