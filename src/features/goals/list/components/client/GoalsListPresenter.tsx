"use client";

import Link from "next/link";
import {
  PiCalendarDotsDuotone,
  PiCaretRight,
  PiCheckCircleBold,
  PiFolderOpenDuotone,
  PiPencilSimpleBold,
  PiPlayBold,
  PiPlusBold,
  PiTargetDuotone,
  PiTrashBold,
} from "react-icons/pi";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageHeader } from "@shared/components/shared/PageHeader";
import { PageLoading } from "@shared/components/shared/PageLoading";
import { Button } from "@shared/components/ui/Button";
import { formatDate } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import { GoalFormModal } from "../../../detail/components/ui/GoalFormModal";

import type { UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { Goal } from "../../types/goal";

type GoalStatus = Goal["status"];
type FilterStatus = GoalStatus | "all";

type Props = {
  goals: Goal[];
  isLoading: boolean;
  counts: { total: number; active: number; completed: number };
  filterStatus: FilterStatus;
  filterCounts: { all: number; active: number; completed: number; archived: number };
  isModalOpen: boolean;
  editingGoal: Goal | null;
  onFilterChange: (status: FilterStatus) => void;
  onCreate: () => void;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
  onSubmit: (data: UpdateGoalInput) => Promise<void>;
  onModalClose: () => void;
};

// --- 日付ユーティリティ ---

function getTodayDateStr() {
  return new Date().toISOString().slice(0, 10);
}

function getDateStrAfterDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function getEndDateUrgency(endDate: string): "overdue" | "soon" | "normal" {
  const dateStr = endDate.slice(0, 10);
  if (dateStr < getTodayDateStr()) return "overdue";
  if (dateStr <= getDateStrAfterDays(7)) return "soon";
  return "normal";
}

// --- ステータス設定 ---

const STATUS_CONFIG: Record<GoalStatus, { label: string; text: string }> = {
  active: { label: "進行中", text: "text-primary" },
  completed: { label: "完了", text: "text-success" },
  archived: { label: "アーカイブ", text: "text-muted-foreground/60" },
};

const FILTERS: { value: FilterStatus; label: string }[] = [
  { value: "all", label: "すべて" },
  { value: "active", label: "進行中" },
  { value: "completed", label: "完了" },
  { value: "archived", label: "アーカイブ" },
];

const MOBILE_FILTERS: { value: FilterStatus; label: string }[] = [
  { value: "active", label: "進行中" },
  { value: "completed", label: "完了" },
];

const STATS = [
  {
    key: "total" as const,
    label: "すべて",
    icon: PiTargetDuotone,
    gradient: "from-blue-50 to-white dark:from-blue-500/10 dark:to-card",
    iconBg: "bg-blue-500",
  },
  {
    key: "active" as const,
    label: "進行中",
    icon: PiPlayBold,
    gradient: "from-orange-50 to-white dark:from-primary/10 dark:to-card",
    iconBg: "bg-primary",
  },
  {
    key: "completed" as const,
    label: "完了",
    icon: PiCheckCircleBold,
    gradient: "from-emerald-50 to-white dark:from-emerald-500/10 dark:to-card",
    iconBg: "bg-emerald-500",
  },
];

const DEFAULT_GOAL_COLOR = "#6B7280";

export function GoalsListPresenter({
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
}: Props) {
  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <PageLoading />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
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
        {/* 統計セクション（PCのみ） */}
        <div className="hidden grid-cols-3 gap-3 sm:grid">
          {STATS.map(({ key, label, icon: Icon, gradient, iconBg }) => (
            <div
              key={key}
              className={cn(
                "flex flex-col gap-2 rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5 sm:py-5",
                gradient,
              )}
            >
              <div className="flex items-center gap-2">
                <div className={cn("flex size-9 items-center justify-center rounded-full", iconBg)}>
                  <Icon className="size-5 text-white" />
                </div>
                <span className="text-muted-foreground text-xs font-semibold tracking-[0.14em] uppercase">
                  {label}
                </span>
              </div>
              <span className="text-foreground text-2xl leading-none font-bold tabular-nums sm:text-[28px]">
                {counts[key]}
              </span>
            </div>
          ))}
        </div>

        {/* フィルター: モバイルはタブ、PCはピルボタン */}
        <div className="sm:hidden">
          <div className="grid grid-cols-2 gap-2">
            {MOBILE_FILTERS.map(({ value, label }) => {
              const isActive = filterStatus === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onFilterChange(value)}
                  className={cn(
                    "flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-semibold transition-colors",
                    isActive
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border text-muted-foreground",
                  )}
                >
                  {label}
                  <span
                    className={cn(
                      "min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-xs font-bold",
                      isActive ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground/60",
                    )}
                  >
                    {filterCounts[value]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          {FILTERS.map(({ value, label }) => {
            const isActive = filterStatus === value;
            return (
              <button
                key={value}
                onClick={() => onFilterChange(value)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
                  isActive
                    ? "bg-primary text-white"
                    : "bg-muted text-muted-foreground hover:bg-muted/80",
                )}
              >
                {label}
                <span
                  className={cn(
                    "text-xs font-semibold tabular-nums",
                    isActive ? "text-white/80" : "text-muted-foreground/60",
                  )}
                >
                  {filterCounts[value]}
                </span>
              </button>
            );
          })}
        </div>

        {/* ゴールリスト */}
        {goals.length === 0 ? (
          <EmptyState
            icon={<PiFolderOpenDuotone className="text-muted-foreground size-6" />}
            title="最初の一歩を踏み出しましょう"
            description="ゴールを作成して、取り組みたいことを整理してみませんか？"
            action={{ label: "ゴールを作成する", onClick: onCreate }}
          />
        ) : (
          <ul className="border-border bg-card divide-border flex flex-col divide-y rounded-xl border">
            {goals.map((goal) => {
              const statusCfg = STATUS_CONFIG[goal.status];
              const dotHex = goal.color ?? DEFAULT_GOAL_COLOR;
              const urgency = goal.endDate ? getEndDateUrgency(goal.endDate) : null;

              return (
                <li key={goal.id}>
                  <Link
                    href={`/goals/${goal.id}`}
                    className="group hover:bg-muted/40 flex items-center gap-4 px-4 py-4 transition-colors duration-150 sm:px-5"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-center justify-between gap-3">
                        <h3
                          className="min-w-0 truncate rounded px-2 py-0.5 text-base font-semibold text-white"
                          style={{ backgroundColor: dotHex }}
                        >
                          {goal.name}
                        </h3>
                        <span
                          className={cn(
                            "shrink-0 text-xs font-semibold tracking-[0.12em] uppercase",
                            statusCfg.text,
                          )}
                        >
                          {statusCfg.label}
                        </span>
                      </div>

                      {goal.description && (
                        <p className="text-muted-foreground line-clamp-1 text-sm">
                          {goal.description}
                        </p>
                      )}

                      <div className="mt-0.5 flex items-center gap-3">
                        {goal.status !== "completed" && goal.endDate ? (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 text-xs",
                              urgency === "overdue"
                                ? "text-destructive font-semibold"
                                : urgency === "soon"
                                  ? "text-warning font-semibold"
                                  : "text-muted-foreground",
                            )}
                          >
                            <PiCalendarDotsDuotone className="size-3" />
                            {urgency === "overdue" && "期日超過 · "}
                            {goal.startDate ? `${formatDate(goal.startDate)} 〜 ` : ""}
                            {formatDate(goal.endDate)}
                          </span>
                        ) : goal.status !== "completed" ? (
                          <span className="text-muted-foreground/60 inline-flex items-center gap-1 text-xs">
                            <PiCalendarDotsDuotone className="size-3" />
                            期間未設定
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div
                      className="flex shrink-0 items-center gap-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100"
                      onClick={(e) => e.preventDefault()}
                    >
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onEdit(goal)}
                        aria-label="編集"
                      >
                        <PiPencilSimpleBold className="size-4" />
                      </Button>
                      <Button
                        variant="ghost-destructive"
                        size="icon-sm"
                        onClick={() => onDelete(goal)}
                        aria-label="削除"
                      >
                        <PiTrashBold className="size-4" />
                      </Button>
                    </div>

                    <PiCaretRight className="text-muted-foreground/40 group-hover:text-foreground size-4 shrink-0 self-center transition-colors" />
                  </Link>
                </li>
              );
            })}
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
}
