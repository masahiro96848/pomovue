"use client";

import { useMemo, useState } from "react";
import {
  PiArrowLeftBold,
  PiCalendarBlankBold,
  PiDotsThreeBold,
  PiFlagDuotone,
  PiNotePencilBold,
  PiTrashBold,
} from "react-icons/pi";

import { Drawer } from "@shared/components/ui/Drawer";
import { cn } from "@shared/lib/utils";

import type { Milestone, MilestoneStatus } from "../../types/milestone";
import type { Task } from "../../types/task";

type Props = {
  open: boolean;
  onClose: () => void;
  milestones: Milestone[];
  tasks: Task[];
  onSelectMilestone: (milestoneId: string | null) => void;
  onEdit: (milestone: Milestone) => void;
  onDelete: (milestone: Milestone) => void;
  onChangeStatus: (milestone: Milestone, status: MilestoneStatus) => void;
};

function formatDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.slice(0, 10).split("-");
  return `${y}/${m}/${d}`;
}

/* ── マイルストーン詳細ビュー ── */

const MILESTONE_STATUS_OPTIONS: { value: MilestoneStatus; label: string }[] = [
  { value: "open", label: "進行中" },
  { value: "closed", label: "クローズ" },
];

function MilestoneDetail({
  milestone,
  taskCount,
  onBack,
  onSelect,
  onEdit,
  onDelete,
  onChangeStatus,
}: {
  milestone: Milestone;
  taskCount: number;
  onBack: () => void;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onChangeStatus: (status: MilestoneStatus) => void;
}) {
  const isClosed = milestone.status === "closed";
  const startDate = formatDate(milestone.startDate);
  const endDate = formatDate(milestone.endDate);
  const hasDateRange = startDate || endDate;

  return (
    <div className="flex flex-col gap-5">
      {/* 戻るボタン */}
      <button
        onClick={onBack}
        className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 text-sm font-medium transition-colors"
      >
        <PiArrowLeftBold className="size-3.5" />
        一覧に戻る
      </button>

      {/* タイトル */}
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            isClosed ? "bg-muted" : "bg-primary/10",
          )}
        >
          <PiFlagDuotone
            className={cn("size-5", isClosed ? "text-muted-foreground" : "text-primary")}
          />
        </div>
        <div className="min-w-0 flex-1">
          <h3
            className={cn(
              "text-lg leading-snug font-bold",
              isClosed && "text-muted-foreground line-through",
            )}
          >
            {milestone.title}
          </h3>
        </div>
      </div>

      {/* ステータス切り替え */}
      <div>
        <p className="text-muted-foreground mb-2 text-xs font-semibold">ステータス</p>
        <div className="bg-muted flex gap-1 rounded-xl p-1">
          {MILESTONE_STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                if (milestone.status !== opt.value) onChangeStatus(opt.value);
              }}
              className={cn(
                "flex-1 rounded-lg px-3 py-2 text-center text-sm font-medium transition-all",
                milestone.status === opt.value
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
      <div className="border-border bg-muted/30 flex flex-col gap-3 rounded-2xl border p-4">
        {hasDateRange && (
          <div className="flex items-center gap-3">
            <PiCalendarBlankBold className="text-muted-foreground size-4 shrink-0" />
            <div>
              <p className="text-muted-foreground text-xs">期間</p>
              <p className="text-sm font-medium">
                {startDate ?? "—"} 〜 {endDate ?? "—"}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <PiFlagDuotone className="text-muted-foreground size-4 shrink-0" />
          <div>
            <p className="text-muted-foreground text-xs">タスク数</p>
            <p className="text-sm font-medium">{taskCount} 件</p>
          </div>
        </div>

        {!hasDateRange && taskCount === 0 && (
          <p className="text-muted-foreground/50 text-sm">詳細情報なし</p>
        )}
      </div>

      {/* 説明 */}
      <div>
        <p className="text-muted-foreground mb-2 text-xs font-semibold">説明</p>
        {milestone.description ? (
          <p className="border-border bg-muted/20 rounded-xl border px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">
            {milestone.description}
          </p>
        ) : (
          <p className="border-border text-muted-foreground/50 rounded-xl border border-dashed px-4 py-3 text-sm">
            説明なし
          </p>
        )}
      </div>

      {/* アクション */}
      <div className="border-border flex flex-col gap-2 border-t pt-5">
        <button
          type="button"
          onClick={onSelect}
          className="bg-primary hover:bg-primary/90 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors"
        >
          <PiFlagDuotone className="size-4" />
          このマイルストーンのタスクを表示
        </button>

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
          マイルストーンを削除
        </button>
      </div>
    </div>
  );
}

/* ── メインコンポーネント ── */

export function MilestoneDrawer({
  open,
  onClose,
  milestones,
  tasks,
  onSelectMilestone,
  onEdit,
  onDelete,
  onChangeStatus,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [optimisticStatus, setOptimisticStatus] = useState<MilestoneStatus | null>(null);

  const taskCountByMilestone = useMemo(() => {
    const counts = new Map<string | null, number>();
    for (const t of tasks) {
      counts.set(t.milestoneId, (counts.get(t.milestoneId) ?? 0) + 1);
    }
    return counts;
  }, [tasks]);

  const noMilestoneCount = taskCountByMilestone.get(null) ?? 0;
  const rawMilestone = selectedId ? (milestones.find((m) => m.id === selectedId) ?? null) : null;
  const selectedMilestone =
    rawMilestone && optimisticStatus !== null
      ? { ...rawMilestone, status: optimisticStatus }
      : rawMilestone;

  const handleClose = () => {
    setSelectedId(null);
    setOptimisticStatus(null);
    onClose();
  };

  const handleSelectFilter = (milestoneId: string | null) => {
    onSelectMilestone(milestoneId);
    handleClose();
  };

  const handleChangeStatus = (status: MilestoneStatus) => {
    if (!rawMilestone) return;
    setOptimisticStatus(status);
    onChangeStatus(rawMilestone, status);
  };

  // 詳細表示中
  if (selectedMilestone && rawMilestone) {
    return (
      <Drawer open={open} onClose={handleClose} title="マイルストーン詳細">
        <MilestoneDetail
          milestone={selectedMilestone}
          taskCount={taskCountByMilestone.get(selectedMilestone.id) ?? 0}
          onBack={() => {
            setSelectedId(null);
            setOptimisticStatus(null);
          }}
          onSelect={() => handleSelectFilter(selectedMilestone.id)}
          onEdit={() => {
            handleClose();
            onEdit(rawMilestone);
          }}
          onDelete={() => {
            handleClose();
            onDelete(rawMilestone);
          }}
          onChangeStatus={handleChangeStatus}
        />
      </Drawer>
    );
  }

  // 一覧表示
  return (
    <Drawer open={open} onClose={handleClose} title="マイルストーン一覧">
      <div className="flex flex-col gap-2">
        {/* マイルストーン未設定 */}
        <button
          onClick={() => handleSelectFilter(null)}
          className="hover:bg-muted/60 flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors"
        >
          <div className="bg-muted flex size-9 items-center justify-center rounded-lg">
            <PiFlagDuotone className="text-muted-foreground size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-sm font-semibold">未分類</span>
            <span className="text-muted-foreground ml-2 text-xs">{noMilestoneCount} タスク</span>
          </div>
        </button>

        {milestones.map((m) => {
          const count = taskCountByMilestone.get(m.id) ?? 0;
          const isClosed = m.status === "closed";
          return (
            <div
              key={m.id}
              className={cn(
                "hover:bg-muted/60 flex items-center gap-3 rounded-xl px-4 py-3 transition-colors",
                isClosed && "opacity-50",
              )}
            >
              <button
                onClick={() => handleSelectFilter(m.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <div className="bg-primary/10 flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <PiFlagDuotone className="text-primary size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "text-sm font-semibold",
                      isClosed && "text-muted-foreground line-through",
                    )}
                  >
                    {m.title}
                  </span>
                  <span className="text-muted-foreground ml-2 text-xs">{count} タスク</span>
                </div>
              </button>
              <button
                onClick={() => setSelectedId(m.id)}
                className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors"
                aria-label={`${m.title} の詳細`}
              >
                <PiDotsThreeBold className="size-5" />
              </button>
            </div>
          );
        })}

        {milestones.length === 0 && (
          <p className="text-muted-foreground py-8 text-center text-sm">
            マイルストーンがありません
          </p>
        )}
      </div>
    </Drawer>
  );
}
