"use client";

import { useState } from "react";
import { PiCalendarBlankBold } from "react-icons/pi";

import { DescriptionField } from "@shared/components/ui/DescriptionField";
import { DetailInfoCard, DetailInfoRow } from "@shared/components/ui/DetailInfoCard";
import { Drawer } from "@shared/components/ui/Drawer";
import { DrawerActionButton } from "@shared/components/ui/DrawerActionButton";
import { SegmentControl } from "@shared/components/ui/SegmentControl";

import type { Goal, GoalStatus } from "../../../types/goal";

type Props = {
  goal: Goal | null;
  open: boolean;
  onClose: () => void;
  onEdit: (goal: Goal) => void;
  onDelete: () => void;
  onChangeStatus: (goal: Goal, status: GoalStatus) => void;
};

const STATUS_OPTIONS: { value: GoalStatus; label: string }[] = [
  { value: "active", label: "進行中" },
  { value: "completed", label: "完了" },
  { value: "archived", label: "アーカイブ" },
];

const formatDate = (dateStr: string | null): string | null => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}（${dayNames[d.getDay()]}）`;
};

/* ── Detail content ── */

const DetailContent = ({
  goal,
  onChangeStatus,
}: {
  goal: Goal;
  onChangeStatus: (goal: Goal, status: GoalStatus) => void;
}) => {
  const startDate = formatDate(goal.startDate);
  const endDate = formatDate(goal.endDate);
  const hasDateRange = startDate || endDate;

  return (
    <div className="flex flex-col gap-5">
      {/* ゴール名 */}
      <div className="flex items-start gap-3">
        {goal.color && (
          <span className="mt-1 size-4 shrink-0 rounded" style={{ backgroundColor: goal.color }} />
        )}
        <p className="text-lg leading-snug font-bold sm:text-xl">{goal.name}</p>
      </div>

      {/* ステータス切り替え */}
      <div>
        <p className="text-muted-foreground mb-2 text-xs font-semibold">ステータス</p>
        <SegmentControl
          value={goal.status}
          onChange={(status) => {
            if (goal.status !== status) onChangeStatus(goal, status);
          }}
          options={STATUS_OPTIONS}
        />
      </div>

      {/* 詳細情報 */}
      {hasDateRange && (
        <DetailInfoCard>
          <DetailInfoRow
            icon={<PiCalendarBlankBold className="size-4" />}
            label="期間"
            value={`${startDate ?? "—"} 〜 ${endDate ?? "—"}`}
          />
        </DetailInfoCard>
      )}

      {/* 説明 */}
      <DescriptionField value={goal.description} />
    </div>
  );
};

/* ── Footer actions ── */

const DetailFooter = ({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) => {
  return (
    <div className="border-border flex flex-col gap-2 border-t pt-5">
      <DrawerActionButton variant="edit" onClick={onEdit} />
      <DrawerActionButton variant="delete" label="ゴールを削除" onClick={onDelete} />
    </div>
  );
};

/* ── Main component ── */

export const GoalDetailDrawer = ({
  goal,
  open,
  onClose,
  onEdit,
  onDelete,
  onChangeStatus,
}: Props) => {
  const [cachedGoal, setCachedGoal] = useState<Goal | null>(null);
  const [optimisticStatus, setOptimisticStatus] = useState<GoalStatus | null>(null);

  if (goal !== null && goal !== cachedGoal) {
    setCachedGoal(goal);
    setOptimisticStatus(null);
  }
  const baseGoal = goal ?? cachedGoal;
  const displayGoal = baseGoal
    ? optimisticStatus !== null
      ? { ...baseGoal, status: optimisticStatus }
      : baseGoal
    : null;

  const handleChangeStatus = (g: Goal, status: GoalStatus) => {
    setOptimisticStatus(status);
    onChangeStatus(g, status);
  };

  if (!displayGoal) return null;

  return (
    <Drawer open={open} onClose={onClose} title="ゴール詳細">
      <DetailContent goal={displayGoal} onChangeStatus={handleChangeStatus} />
      <DetailFooter
        onEdit={() => {
          onClose();
          onEdit(displayGoal);
        }}
        onDelete={() => {
          onDelete();
          onClose();
        }}
      />
    </Drawer>
  );
};
