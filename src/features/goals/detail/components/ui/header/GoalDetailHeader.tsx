"use client";

import {
  PiArchiveDuotone,
  PiArrowCounterClockwiseDuotone,
  PiCalendarDotsDuotone,
  PiCheckCircleDuotone,
  PiPencilSimpleBold,
  PiTrashBold,
} from "react-icons/pi";

import { GOAL_STATUS } from "@features/goals/constants";
import { formatWorkMinutes } from "@features/goals/list/lib/goal-display";
import { formatDate } from "@shared/lib/date";

import type { Goal, GoalStatus } from "../../../types/goal";
import type { GoalDetailStats } from "../../../types/goal-stats";

const DEFAULT_GOAL_COLOR = "#6B7280";

type Props = {
  goal: Goal;
  stats: GoalDetailStats;
  onEdit: () => void;
  onDelete: () => void;
  onChangeStatus: (status: GoalStatus) => void;
};

const STATUS_LABEL: Record<GoalStatus, string> = {
  active: "進行中",
  completed: "完了",
  archived: "アーカイブ",
};

export const GoalDetailHeader = ({ goal, stats, onEdit, onDelete, onChangeStatus }: Props) => {
  const color = goal.color ?? DEFAULT_GOAL_COLOR;
  const isArchived = goal.status === GOAL_STATUS.ARCHIVED;
  const totalTasks = stats.todoTaskCount + stats.doneTaskCount;

  return (
    <section className="relative overflow-hidden rounded-2xl text-white shadow-sm">
      {/* グラデーション背景 + 装飾円 */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color}, #000 22%))`,
        }}
        aria-hidden
      />
      <div className="absolute -top-20 -right-16 size-72 rounded-full bg-white/10" aria-hidden />
      <div className="absolute -bottom-24 -left-12 size-72 rounded-full bg-black/10" aria-hidden />
      <div className="absolute top-1/3 right-1/3 size-40 rounded-full bg-white/5" aria-hidden />

      <div className="relative flex flex-col gap-6 p-5 sm:p-7">
        {/* 上段: ステータス + 操作ボタン */}
        <div className="flex items-start justify-between gap-3">
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase backdrop-blur-sm">
            {STATUS_LABEL[goal.status]}
          </span>

          <div className="flex shrink-0 items-center gap-1.5">
            <HeroIconButton onClick={onEdit} ariaLabel="編集">
              <PiPencilSimpleBold className="size-3.5" />
            </HeroIconButton>
            {goal.status === GOAL_STATUS.ACTIVE && (
              <HeroIconButton
                onClick={() => onChangeStatus(GOAL_STATUS.COMPLETED)}
                ariaLabel="完了にする"
              >
                <PiCheckCircleDuotone className="size-3.5" />
              </HeroIconButton>
            )}
            {isArchived ? (
              <HeroIconButton onClick={() => onChangeStatus(GOAL_STATUS.ACTIVE)} ariaLabel="復元">
                <PiArrowCounterClockwiseDuotone className="size-3.5" />
              </HeroIconButton>
            ) : (
              <HeroIconButton
                onClick={() => onChangeStatus(GOAL_STATUS.ARCHIVED)}
                ariaLabel="アーカイブ"
              >
                <PiArchiveDuotone className="size-3.5" />
              </HeroIconButton>
            )}
            <HeroIconButton onClick={onDelete} ariaLabel="削除" destructive>
              <PiTrashBold className="size-3.5" />
            </HeroIconButton>
          </div>
        </div>

        {/* 中段: ゴール名 + 期間 */}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl leading-tight font-bold tracking-tight drop-shadow-sm sm:text-3xl">
            {goal.name}
          </h1>
          {goal.endDate ? (
            <p className="inline-flex items-center gap-2 text-base font-medium text-white/90 sm:text-lg">
              <PiCalendarDotsDuotone className="size-5" />
              {goal.startDate ? `${formatDate(goal.startDate)} 〜 ` : ""}
              {formatDate(goal.endDate)}
            </p>
          ) : (
            <p className="inline-flex items-center gap-2 text-base text-white/70 sm:text-lg">
              <PiCalendarDotsDuotone className="size-5" />
              期間未設定
            </p>
          )}
        </div>

        {/* 下段: メトリクス（4 カラム） */}
        <div className="grid grid-cols-2 gap-4 border-t border-white/20 pt-5 sm:grid-cols-4 sm:gap-6 sm:pt-6">
          <Metric
            label="累計ポモドーロ"
            value={`${stats.cumulativePomodoroCount}`}
            unit="pomo"
            emphasized
          />
          <Metric
            label="累計時間"
            value={formatWorkMinutes(stats.cumulativeWorkMinutes)}
            emphasized
          />
          <Metric label="今週" value={`${stats.weeklyPomodoroCount}`} unit="pomo" />
          <Metric label="完了" value={`${stats.doneTaskCount} / ${totalTasks}`} unit="tasks" />
        </div>
      </div>
    </section>
  );
};

type HeroIconButtonProps = {
  onClick: () => void;
  ariaLabel: string;
  children: React.ReactNode;
  destructive?: boolean;
};

const HeroIconButton = ({ onClick, ariaLabel, children, destructive }: HeroIconButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={ariaLabel}
    className={
      destructive
        ? "hover:bg-destructive/70 inline-flex size-8 items-center justify-center rounded-lg border border-white/30 bg-white/15 text-white backdrop-blur-sm transition-colors"
        : "inline-flex size-8 items-center justify-center rounded-lg border border-white/30 bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
    }
  >
    {children}
  </button>
);

type MetricProps = {
  label: string;
  value: string;
  unit?: string;
  emphasized?: boolean;
};

const Metric = ({ label, value, unit, emphasized }: MetricProps) => (
  <div className="flex flex-col gap-2">
    <span className="text-sm font-semibold tracking-[0.1em] text-white/80 sm:text-base">
      {label}
    </span>
    <div className="flex items-baseline gap-2">
      <span
        className={
          emphasized
            ? "text-3xl leading-none font-bold tabular-nums drop-shadow-sm sm:text-4xl"
            : "text-2xl leading-none font-bold tabular-nums sm:text-3xl"
        }
      >
        {value}
      </span>
      {unit && <span className="text-base font-medium text-white/80 sm:text-lg">{unit}</span>}
    </div>
  </div>
);
