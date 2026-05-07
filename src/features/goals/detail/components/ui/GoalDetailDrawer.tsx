"use client";

import { useState } from "react";
import { PiCalendarBlankBold, PiNotePencilBold, PiTrashBold } from "react-icons/pi";

import { Drawer } from "@shared/components/ui/Drawer";
import { cn } from "@shared/lib/utils";

import type { Goal, GoalStatus } from "../../types/goal";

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

function formatDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}（${dayNames[d.getDay()]}）`;
}

/* ── Detail content ── */

function DetailContent({
  goal,
  onChangeStatus,
}: {
  goal: Goal;
  onChangeStatus: (goal: Goal, status: GoalStatus) => void;
}) {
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
        <div className="bg-muted flex gap-1 rounded-xl p-1">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                if (goal.status !== opt.value) onChangeStatus(goal, opt.value);
              }}
              className={cn(
                "flex-1 rounded-lg px-3 py-2 text-center text-sm font-medium transition-all",
                goal.status === opt.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 詳細情報 */}
      {hasDateRange && (
        <div className="border-border bg-muted/30 flex flex-col gap-3 rounded-2xl border p-4">
          <div className="flex items-center gap-3">
            <PiCalendarBlankBold className="text-muted-foreground size-4 shrink-0" />
            <div>
              <p className="text-muted-foreground text-xs">期間</p>
              <p className="text-sm font-medium">
                {startDate ?? "—"} 〜 {endDate ?? "—"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 説明 */}
      <div>
        <p className="text-muted-foreground mb-2 text-xs font-semibold">説明</p>
        {goal.description ? (
          <p className="border-border bg-muted/20 rounded-xl border px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">
            {goal.description}
          </p>
        ) : (
          <p className="border-border text-muted-foreground/50 rounded-xl border border-dashed px-4 py-3 text-sm">
            説明なし
          </p>
        )}
      </div>
    </div>
  );
}

/* ── Footer actions ── */

function DetailFooter({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="border-border flex flex-col gap-2 border-t pt-5">
      <button
        type="button"
        onClick={onEdit}
        className="text-muted-foreground hover:text-foreground hover:bg-muted flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-colors"
      >
        <PiNotePencilBold className="size-4" />
        編集
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="text-muted-foreground hover:text-destructive flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs transition-colors"
      >
        <PiTrashBold className="size-3.5" />
        ゴールを削除
      </button>
    </div>
  );
}

/* ── Main component ── */

export function GoalDetailDrawer({ goal, open, onClose, onEdit, onDelete, onChangeStatus }: Props) {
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
}
