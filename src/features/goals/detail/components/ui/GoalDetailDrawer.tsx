"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  PiCalendarBlankBold,
  PiMinusBold,
  PiNotePencilBold,
  PiTrashBold,
  PiXBold,
} from "react-icons/pi";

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

function DetailFooter({ onClose, onDelete }: { onClose: () => void; onDelete: () => void }) {
  return (
    <div className="border-border flex flex-col gap-2 border-t px-5 py-4 sm:px-6">
      <button
        type="button"
        onClick={() => {
          onDelete();
          onClose();
        }}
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
  const [mounted, setMounted] = useState<boolean>(false);
  const [visible, setVisible] = useState<boolean>(false);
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

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      document.body.style.overflow = "hidden";
    } else {
      setVisible(false);
      const timer = setTimeout(() => setMounted(false), 300);
      document.body.style.overflow = "";
      return () => clearTimeout(timer);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!mounted || !displayGoal) return null;

  return createPortal(
    <>
      {/* Overlay */}
      <div
        className={cn(
          "fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300",
          visible ? "opacity-100" : "opacity-0",
        )}
        onClick={onClose}
      />

      {/* Mobile: bottom sheet */}
      <div
        className={cn(
          "bg-card fixed inset-x-0 bottom-0 z-[70] flex max-h-[85dvh] flex-col rounded-t-2xl shadow-2xl",
          "transition-transform duration-300 ease-out",
          "sm:hidden",
          visible ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="flex justify-center pt-3 pb-1">
          <PiMinusBold className="text-muted-foreground/40 size-5" />
        </div>

        <div className="border-border flex items-center justify-between border-b px-5 pb-3">
          <h2 className="text-base font-bold">ゴール詳細</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(displayGoal);
              }}
              className="text-muted-foreground hover:text-foreground hover:bg-muted flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors"
            >
              <PiNotePencilBold className="size-3.5" />
              編集
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-muted text-muted-foreground hover:text-foreground flex size-9 items-center justify-center rounded-full transition-colors"
            >
              <PiXBold className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <DetailContent goal={displayGoal} onChangeStatus={handleChangeStatus} />
        </div>

        <DetailFooter onClose={onClose} onDelete={onDelete} />

        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>

      {/* Desktop: side drawer from right */}
      <div
        className={cn(
          "bg-card fixed top-0 right-0 z-[70] hidden h-full w-full max-w-md flex-col shadow-2xl sm:flex",
          "transition-transform duration-300 ease-in-out",
          visible ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="border-border flex items-center justify-between border-b px-6 py-5">
          <h2 className="text-base font-bold">ゴール詳細</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(displayGoal);
              }}
              className="text-muted-foreground hover:text-foreground hover:bg-muted flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition-colors"
            >
              <PiNotePencilBold className="size-4" />
              編集
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-8 items-center justify-center rounded-lg transition-colors"
            >
              <PiXBold className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-6">
          <DetailContent goal={displayGoal} onChangeStatus={handleChangeStatus} />
        </div>

        <DetailFooter onClose={onClose} onDelete={onDelete} />
      </div>
    </>,
    document.body,
  );
}
