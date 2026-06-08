import { PiFolderOpenDuotone, PiPlusBold, PiWarningCircleDuotone } from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";
import { Button } from "@shared/components/ui/Button";

import { GoalCard } from "./ui/GoalCard";
import { GoalsFilter } from "./ui/GoalsFilter";

import type { components } from "@external/api-client/generated/types";
import type { ReactNode } from "react";
import type { FilterCounts, FilterStatus } from "./ui/GoalsFilter";

type Goal = components["schemas"]["Goal"];

type Props = {
  goals: Goal[];
  isPending: boolean;
  isError: boolean;
  filterStatus: FilterStatus;
  filterCounts: FilterCounts;
  onFilterChange: (status: FilterStatus) => void;
  onCreate: () => void;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
};

export const GoalsListPresenter = ({
  goals,
  isPending,
  isError,
  filterStatus,
  filterCounts,
  onFilterChange,
  onCreate,
  onEdit,
  onDelete,
}: Props) => {
  const renderBody = (): ReactNode => {
    if (isPending) return <PageLoading />;

    if (isError) {
      return (
        <EmptyState
          icon={<PiWarningCircleDuotone className="text-muted-foreground size-6" />}
          title="ゴールを読み込めませんでした"
          description="時間をおいて再度お試しください。"
        />
      );
    }

    return (
      <div className="flex flex-col gap-6">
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
    );
  };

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

      {renderBody()}
    </div>
  );
};
