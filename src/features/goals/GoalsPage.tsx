"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  PiCalendarDotsDuotone,
  PiCaretRight,
  PiFolderOpenDuotone,
  PiPlusBold,
} from "react-icons/pi";
import { toast } from "sonner";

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
  active: { label: "進行中", text: "text-blue-600" },
  completed: { label: "完了", text: "text-emerald-600" },
  archived: { label: "アーカイブ", text: "text-amber-600" },
};

const FILTERS: {
  value: FilterStatus;
  label: string;
  inactive: string;
  active: string;
  inactiveCount: string;
}[] = [
  {
    value: "all",
    label: "すべて",
    inactive: "bg-slate-100 text-slate-600 hover:bg-slate-200",
    active: "bg-slate-700 text-white",
    inactiveCount: "text-slate-400",
  },
  {
    value: "active",
    label: "進行中",
    inactive: "bg-blue-50 text-blue-700 hover:bg-blue-100",
    active: "bg-blue-500 text-white",
    inactiveCount: "text-blue-400",
  },
  {
    value: "completed",
    label: "完了",
    inactive: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
    active: "bg-emerald-500 text-white",
    inactiveCount: "text-emerald-400",
  },
  {
    value: "archived",
    label: "アーカイブ",
    inactive: "bg-amber-50 text-amber-700 hover:bg-amber-100",
    active: "bg-amber-500 text-white",
    inactiveCount: "text-amber-500/60",
  },
];

const STATS = [
  {
    key: "total" as const,
    label: "すべて",
    wrapper: "bg-slate-50 border-slate-200",
    labelColor: "text-slate-500",
    valueColor: "text-slate-800",
  },
  {
    key: "active" as const,
    label: "進行中",
    wrapper: "bg-blue-50 border-blue-200",
    labelColor: "text-blue-600",
    valueColor: "text-blue-800",
  },
  {
    key: "completed" as const,
    label: "完了",
    wrapper: "bg-emerald-50 border-emerald-200",
    labelColor: "text-emerald-600",
    valueColor: "text-emerald-800",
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
        <div className="text-muted-foreground py-12 text-center text-sm">読み込み中...</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      {/* ヘッダー */}
      <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground mb-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
            Goals
          </p>
          <h1 className="text-foreground text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
            ゴール
          </h1>
          <p className="text-muted-foreground mt-1.5 max-w-prose text-sm leading-relaxed">
            取り組んでいることを束ね、終わるまでの道筋を見通す場所。
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={handleCreate}
            className="bg-primary hover:bg-primary/90 inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold text-white transition-colors duration-150"
          >
            <PiPlusBold className="size-4" />
            <span className="hidden sm:inline">新規ゴール</span>
            <span className="sm:hidden">追加</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        {/* 統計セクション */}
        <div className="grid grid-cols-3 gap-3">
          {STATS.map(({ key, label, wrapper, labelColor, valueColor }) => (
            <div
              key={key}
              className={cn(
                "flex flex-col gap-1 rounded-xl border px-4 py-4 sm:px-5 sm:py-5",
                wrapper,
              )}
            >
              <span
                className={cn("text-[11px] font-semibold tracking-[0.14em] uppercase", labelColor)}
              >
                {label}
              </span>
              <span
                className={cn(
                  "text-2xl leading-none font-bold tabular-nums sm:text-[28px]",
                  valueColor,
                )}
              >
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
            {FILTERS.map(({ value, label, inactive, active, inactiveCount }) => {
              const isActive = filterStatus === value;
              return (
                <button
                  key={value}
                  onClick={() => setFilterStatus(value)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
                    isActive ? active : inactive,
                  )}
                >
                  {label}
                  <span
                    className={cn(
                      "text-[11px] font-semibold tabular-nums",
                      isActive ? "text-white/80" : inactiveCount,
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
          <div className="flex flex-col items-center justify-center gap-3 py-20">
            <div className="bg-muted flex size-12 items-center justify-center rounded-full">
              <PiFolderOpenDuotone className="text-muted-foreground size-6" />
            </div>
            <p className="text-foreground text-base font-medium">ゴールがありません</p>
            <p className="text-muted-foreground text-sm">
              新しいゴールを作成して作業を整理しましょう
            </p>
            <button
              onClick={handleCreate}
              className="bg-primary text-primary-foreground hover:bg-primary/90 mt-1 rounded-xl px-4 py-2 text-sm font-semibold shadow-sm transition-all"
            >
              ゴールを作成する
            </button>
          </div>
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
                    {/* カラードット */}
                    <span
                      className="mt-1.5 size-2.5 shrink-0 self-start rounded-full"
                      style={{ backgroundColor: dotHex }}
                      aria-hidden
                    />

                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      {/* 名前 + ステータス */}
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-foreground group-hover:text-primary min-w-0 truncate text-[15px] font-semibold transition-colors">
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
                                ? "font-semibold text-red-500"
                                : urgency === "soon"
                                  ? "text-primary font-semibold"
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
                      <button
                        onClick={() => handleEdit(goal)}
                        className="text-muted-foreground hover:text-foreground rounded-md p-1.5 transition-colors"
                        title="編集"
                      >
                        <svg
                          className="size-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"
                          />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDelete(goal)}
                        className="text-muted-foreground hover:text-destructive rounded-md p-1.5 transition-colors"
                        title="削除"
                      >
                        <svg
                          className="size-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                          />
                        </svg>
                      </button>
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
