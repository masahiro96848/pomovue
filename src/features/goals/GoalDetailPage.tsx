"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  PiArrowLeft,
  PiCalendarDotsDuotone,
  PiPencilSimpleDuotone,
  PiTrashDuotone,
} from "react-icons/pi";
import { toast } from "sonner";

import { GoalFormModal } from "./components/GoalFormModal";
import { deleteGoal } from "./fetchers/deleteGoal";
import { fetchGoal } from "./fetchers/fetchGoal";
import { updateGoal } from "./fetchers/updateGoal";

import type { Goal } from "./types";

type GoalDetailState =
  | { goal: null; isLoading: true }
  | { goal: Goal; isLoading: false }
  | { goal: null; isLoading: false; error: string };

type Props = {
  goalId: string;
};

const STATUS_CONFIG: Record<Goal["status"], { label: string }> = {
  active: { label: "進行中" },
  completed: { label: "完了" },
  archived: { label: "アーカイブ" },
};

const DEFAULT_GOAL_COLOR = "#6B7280";

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.slice(0, 10).split("-");
  return `${y}/${m}/${d}`;
}

export function GoalDetailPage({ goalId }: Props) {
  const router = useRouter();
  const [state, setState] = useState<GoalDetailState>({ goal: null, isLoading: true });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchGoal(goalId)
      .then((goal) => {
        if (!cancelled) setState({ goal, isLoading: false });
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          const message = e instanceof Error ? e.message : "ゴールの取得に失敗しました";
          setState({ goal: null, isLoading: false, error: message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [goalId, version]);

  const reload = () => {
    setState({ goal: null, isLoading: true });
    setVersion((v) => v + 1);
  };

  const handleDelete = async () => {
    if (!state.goal || state.isLoading) return;
    if (!window.confirm(`「${state.goal.name}」を削除しますか？`)) return;
    try {
      await deleteGoal(state.goal.id);
      toast.success("ゴールを削除しました");
      router.push("/goals");
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "ゴールの削除に失敗しました";
      toast.error(message);
    }
  };

  const handleSubmit = async (data: Record<string, unknown>) => {
    if (!state.goal) return;
    try {
      await updateGoal(state.goal.id, data);
      toast.success("ゴールを更新しました");
      setIsModalOpen(false);
      reload();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "ゴールの更新に失敗しました";
      toast.error(message);
    }
  };

  if (state.isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-6">
        <div className="text-muted-foreground py-12 text-center text-sm">読み込み中...</div>
      </div>
    );
  }

  if (!state.goal) {
    const errorMessage = "error" in state ? state.error : "ゴールが見つかりません";
    return (
      <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-6">
        <Link
          href="/goals"
          className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
        >
          <PiArrowLeft className="size-4" />
          ゴール一覧
        </Link>
        <div className="text-muted-foreground py-12 text-center text-sm">{errorMessage}</div>
      </div>
    );
  }

  const { goal } = state;
  const color = goal.color ?? DEFAULT_GOAL_COLOR;
  const statusCfg = STATUS_CONFIG[goal.status];
  const startDate = goal.startDate ? formatDate(goal.startDate) : null;
  const endDate = goal.endDate ? formatDate(goal.endDate) : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-6">
      {/* 戻るリンク */}
      <Link
        href="/goals"
        className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
      >
        <PiArrowLeft className="size-4" />
        ゴール一覧
      </Link>

      {/* バナー */}
      <section className="relative mb-6 overflow-hidden rounded-2xl p-5 sm:p-6">
        {/* 背景: ゴールカラーのグラデ + デコ円 */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color}, #000 22%))`,
          }}
        />
        <div className="absolute -top-16 -right-16 size-64 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 -left-12 size-64 rounded-full bg-black/10" />
        <div className="absolute top-1/2 right-1/3 size-32 rounded-full bg-white/5" />

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            {/* ステータス */}
            <div className="mb-3 flex items-center gap-2">
              <span className="text-[11px] font-semibold tracking-[0.16em] text-white/80 uppercase">
                {statusCfg.label}
              </span>
            </div>

            <h1 className="min-w-0 text-xl leading-tight font-bold tracking-tight text-white drop-shadow-sm sm:text-2xl">
              {goal.name}
            </h1>

            {goal.description && (
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-white/85">
                {goal.description}
              </p>
            )}

            {(startDate || endDate) && (
              <div className="mt-3 flex items-center gap-1.5 text-xs text-white/80">
                <PiCalendarDotsDuotone className="size-3.5" />
                <span>
                  {startDate ?? "—"} 〜 {endDate ?? "—"}
                </span>
              </div>
            )}
          </div>

          {/* アクションボタン */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => setIsModalOpen(true)}
              aria-label="ゴールを編集"
              className="inline-flex size-8 items-center justify-center rounded-lg border border-white/30 bg-white/15 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/25"
            >
              <PiPencilSimpleDuotone className="size-3.5" />
            </button>
            <button
              onClick={handleDelete}
              aria-label="ゴールを削除"
              className="inline-flex size-8 items-center justify-center rounded-lg border border-white/30 bg-white/15 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-red-500/60"
            >
              <PiTrashDuotone className="size-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* ゴール情報カード */}
      <section className="border-border bg-card rounded-xl border p-5 sm:p-6">
        <h2 className="text-foreground mb-4 text-sm font-semibold">ゴール情報</h2>
        <dl className="divide-border divide-y">
          <div className="flex items-start gap-4 py-3 first:pt-0">
            <dt className="text-muted-foreground w-24 shrink-0 text-sm">ステータス</dt>
            <dd className="text-foreground text-sm">{statusCfg.label}</dd>
          </div>
          <div className="flex items-start gap-4 py-3">
            <dt className="text-muted-foreground w-24 shrink-0 text-sm">説明</dt>
            <dd className="text-foreground text-sm whitespace-pre-wrap">
              {goal.description || "—"}
            </dd>
          </div>
          <div className="flex items-start gap-4 py-3">
            <dt className="text-muted-foreground w-24 shrink-0 text-sm">カラー</dt>
            <dd className="flex items-center gap-2">
              <span className="size-4 rounded-full" style={{ backgroundColor: color }} />
            </dd>
          </div>
          <div className="flex items-start gap-4 py-3">
            <dt className="text-muted-foreground w-24 shrink-0 text-sm">期間</dt>
            <dd className="text-foreground text-sm">
              {startDate || endDate ? `${startDate ?? "—"} 〜 ${endDate ?? "—"}` : "未設定"}
            </dd>
          </div>
          <div className="flex items-start gap-4 py-3 last:pb-0">
            <dt className="text-muted-foreground w-24 shrink-0 text-sm">作成日</dt>
            <dd className="text-foreground text-sm">{formatDate(goal.createdAt)}</dd>
          </div>
        </dl>
      </section>

      <GoalFormModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
        goal={goal}
      />
    </div>
  );
}
