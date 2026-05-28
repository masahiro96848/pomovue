"use client";

import { PiFolderOpenDuotone, PiPlusBold } from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";
import { Button } from "@shared/components/ui/Button";

import { GoalFormModal } from "../../../detail/components/ui/goal/GoalFormModal";
import { GoalCard } from "../ui/goal-card/GoalCard";
import { GoalsFilter } from "../ui/goal-filter/GoalsFilter";
import { GoalsStatsBar } from "../ui/goal-stats/GoalsStatsBar";

import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { Goal, GoalWithStats } from "../../types/goal";
import type { FilterCounts, FilterStatus } from "../ui/goal-filter/GoalsFilter";

type Props = {
  goals: GoalWithStats[];
  isLoading: boolean;
  counts: { active: number; completed: number };
  filterStatus: FilterStatus;
  filterCounts: FilterCounts;
  isModalOpen: boolean;
  editingGoal: Goal | null;
  onFilterChange: (status: FilterStatus) => void;
  onCreate: () => void;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
  onSubmit: (data: UpdateGoalInput) => Promise<void>;
  onModalClose: () => void;
};

export const GoalsListPresenter = ({
  goals,
  isLoading,
  counts,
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
}: Props) => {
  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <PageLoading />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <PageHeader
        englishLabel="Goals"
        title="ゴール"
        description="やりたいことをゴールにまとめて、少しずつ前に進もう。"
        action={
          <Button onClick={onCreate}>
            <PiPlusBold className="size-4" />
            <span className="hidden sm:inline">新規ゴール</span>
            <span className="sm:hidden">追加</span>
          </Button>
        }
      />

      <div className="flex flex-col gap-6">
        <GoalsStatsBar counts={counts} />
        <GoalsFilter value={filterStatus} counts={filterCounts} onChange={onFilterChange} />

        {goals.length === 0 ? (
          <EmptyState
            icon={<PiFolderOpenDuotone className="text-muted-foreground size-6" />}
            title="最初の一歩を踏み出しましょう"
            description="ゴールを作成して、取り組みたいことを整理してみませんか？"
            action={{ label: "ゴールを作成する", onClick: onCreate }}
          />
        ) : (
          <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {goals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </ul>
        )}
      </div>

      <GoalFormModal
        open={isModalOpen}
        onClose={onModalClose}
        onSubmit={onSubmit}
        goal={editingGoal}
      />
    </div>
  );
};
