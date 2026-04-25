"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
import { toast } from "sonner";

import { EmptyState } from "@components/shared/EmptyState";
import { PageHeader } from "@components/shared/PageHeader";
import { PageLoading } from "@components/shared/PageLoading";
import { Button } from "@components/ui/Button";

import { cn } from "@lib/utils";

import { GoalFormModal } from "./components/GoalFormModal";
import { createGoal } from "./fetchers/createGoal";
import { deleteGoal } from "./fetchers/deleteGoal";
import { fetchGoals } from "./fetchers/fetchGoals";
import { updateGoal } from "./fetchers/updateGoal";

import type { Goal } from "./types";
import type { CreateGoalInput } from "@schemas/goal";

type GoalStatus = Goal["status"];
type FilterStatus = GoalStatus | "all";

type GoalsState = {
  data: Goal[];
  isLoading: boolean;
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

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.slice(0, 10).split("-");
  return `${y}/${m}/${d}`;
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

const FILTERS: {
  value: FilterStatus;
  label: string;
}[] = [
  { value: "all", label: "すべて" },
  { value: "active", label: "進行中" },
  { value: "completed", label: "完了" },
  { value: "archived", label: "アーカイブ" },
];

const STATS = [
  {
    key: "total" as const,
    label: "すべて",
    icon: PiTargetDuotone,
  },
  {
    key: "active" as const,
    label: "進行中",
    icon: PiPlayBold,
  },
  {
    key: "completed" as const,
    label: "完了",
    icon: PiCheckCircleBold,
  },
];

const DEFAULT_GOAL_COLOR = "#6B7280";

export function GoalsPage() {
  const [state, setState] = useState<GoalsState>({ data: [], isLoading: true });
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("active");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchGoals()
      .then((data) => {
        if (!cancelled) setState({ data, isLoading: false });
      })
      .catch(() => {
        if (!cancelled) {
          setState({ data: [], isLoading: false });
          toast.error("ゴールの取得に失敗しました");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [version]);

  const reload = () => {
    setState((prev) => ({ ...prev, isLoading: true }));
    setVersion((v) => v + 1);
  };

  const counts = useMemo(() => {
    const active = state.data.filter((g) => g.status === "active").length;
    const completed = state.data.filter((g) => g.status === "completed").length;
    return { total: state.data.length, active, completed };
  }, [state.data]);

  const filtered = useMemo(() => {
    if (filterStatus === "all") return state.data;
    return state.data.filter((g) => g.status === filterStatus);
  }, [state.data, filterStatus]);

  const filterCounts = useMemo(() => {
    const archived = state.data.filter((g) => g.status === "archived").length;
    return { all: state.data.length, active: counts.active, completed: counts.completed, archived };
  }, [state.data, counts]);

  const handleCreate = () => {
    setEditingGoal(null);
    setIsModalOpen(true);
  };

  const handleEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setIsModalOpen(true);
  };

  const handleDelete = async (goal: Goal) => {
    if (!window.confirm(`「${goal.name}」を削除しますか？`)) return;
    try {
      await deleteGoal(goal.id);
      toast.success("ゴールを削除しました");
      reload();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "ゴールの削除に失敗しました";
      toast.error(message);
    }
  };

  const handleSubmit = async (data: Record<string, unknown>) => {
    try {
      if (editingGoal) {
        await updateGoal(editingGoal.id, data);
        toast.success("ゴールを更新しました");
      } else {
        await createGoal(data as CreateGoalInput);
        toast.success("ゴールを作成しました");
      }
      setIsModalOpen(false);
      reload();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "ゴールの保存に失敗しました";
      toast.error(message);
    }
  };

  if (state.isLoading) {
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
        description="取り組んでいることを束ね、終わるまでの道筋を見通す場所。"
        action={
          <Button onClick={handleCreate}>
            <PiPlusBold className="size-4" />
            <span className="hidden sm:inline">新規ゴール</span>
            <span className="sm:hidden">追加</span>
          </Button>
        }
      />

      <div className="flex flex-col gap-6">
        {/* 統計セクション */}
        <div className="grid grid-cols-3 gap-3">
          {STATS.map(({ key, label, icon: Icon }) => (
            <div
              key={key}
              className="bg-card flex flex-col gap-1 rounded-xl border px-4 py-4 sm:px-5 sm:py-5"
            >
              <div className="flex items-center gap-1.5">
                <Icon className="text-primary size-3.5" />
                <span className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em] uppercase">
                  {label}
                </span>
              </div>
              <span className="text-foreground text-2xl leading-none font-bold tabular-nums sm:text-[28px]">
                {counts[key]}
              </span>
            </div>
          ))}
        </div>

        {/* フィルター */}
        <div className="flex items-center gap-2">
          {/* モバイル: プルダウン */}
          <div className="flex-1 sm:hidden">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
              className="border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm transition-colors outline-none focus-visible:ring-2"
            >
              {FILTERS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}（{filterCounts[value]}）
                </option>
              ))}
            </select>
          </div>

          {/* デスクトップ: pill タブ */}
          <div className="hidden flex-1 items-center gap-2 sm:flex">
            {FILTERS.map(({ value, label }) => {
              const isActive = filterStatus === value;
              return (
                <button
                  key={value}
                  onClick={() => setFilterStatus(value)}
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
                      "text-[11px] font-semibold tabular-nums",
                      isActive ? "text-white/80" : "text-muted-foreground/60",
                    )}
                  >
                    {filterCounts[value]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ゴールリスト */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={<PiFolderOpenDuotone className="text-muted-foreground size-6" />}
            title="まだゴールがありません"
            description="最初のゴールを設定して、作業を整理しましょう。"
            action={{ label: "ゴールを作成する", onClick: handleCreate }}
          />
        ) : (
          <ul className="border-border bg-card divide-border flex flex-col divide-y rounded-xl border">
            {filtered.map((goal) => {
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
                      {/* 名前 + ステータス */}
                      <div className="flex items-center justify-between gap-3">
                        <h3
                          className="group-hover:text-primary min-w-0 truncate rounded px-2 py-0.5 text-[15px] font-semibold text-white transition-colors"
                          style={{ backgroundColor: dotHex }}
                        >
                          {goal.name}
                        </h3>
                        <span
                          className={cn(
                            "shrink-0 text-[11px] font-semibold tracking-[0.12em] uppercase",
                            statusCfg.text,
                          )}
                        >
                          {statusCfg.label}
                        </span>
                      </div>

                      {/* 説明文 */}
                      {goal.description && (
                        <p className="text-muted-foreground line-clamp-1 text-xs">
                          {goal.description}
                        </p>
                      )}

                      {/* 期日情報 */}
                      <div className="mt-0.5 flex items-center gap-3">
                        {goal.status !== "completed" && goal.endDate ? (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 text-[11px]",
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
                          <span className="text-muted-foreground/60 inline-flex items-center gap-1 text-[11px]">
                            <PiCalendarDotsDuotone className="size-3" />
                            期間未設定
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* アクションボタン */}
                    <div
                      className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100"
                      onClick={(e) => e.preventDefault()}
                    >
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleEdit(goal)}
                        title="編集"
                      >
                        <PiPencilSimpleBold className="size-4" />
                      </Button>
                      <Button
                        variant="ghost-destructive"
                        size="icon-sm"
                        onClick={() => handleDelete(goal)}
                        title="削除"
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
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
        goal={editingGoal}
      />
    </div>
  );
}
