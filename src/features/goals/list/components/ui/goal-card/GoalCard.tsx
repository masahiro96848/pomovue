"use client";

import Link from "next/link";
import { PiCalendarDotsDuotone, PiPencilSimpleBold, PiTrashBold } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";
import { formatDate } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import {
  DEFAULT_GOAL_COLOR,
  STATUS_CONFIG,
  formatWorkMinutes,
  getEndDateUrgency,
} from "../../../lib/goal-display";

import type { Goal, GoalWithStats } from "../../../types/goal";

type Props = {
  goal: GoalWithStats;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
};

const URGENCY_TEXT_CLASS = {
  overdue: "text-destructive font-semibold",
  soon: "text-warning font-semibold",
  normal: "text-muted-foreground",
} as const;

export const GoalCard = ({ goal, onEdit, onDelete }: Props) => {
  const statusCfg = STATUS_CONFIG[goal.status];
  const labelColor = goal.color ?? DEFAULT_GOAL_COLOR;
  const urgency = goal.endDate ? getEndDateUrgency(goal.endDate) : null;
  const { weeklyPomodoroCount, cumulativePomodoroCount, cumulativeWorkMinutes, todoTaskCount } =
    goal.stats;

  return (
    <li className="border-border bg-card group hover:border-foreground/15 relative overflow-hidden rounded-2xl border transition-all hover:shadow-sm">
      {/* カード全体をクリック可能にするオーバーレイリンク */}
      <Link
        href={`/goals/${goal.id}`}
        aria-label={`${goal.name} の詳細`}
        className="focus-visible:ring-ring/50 absolute inset-0 z-0 rounded-2xl focus-visible:ring-2 focus-visible:outline-none"
      />

      <div className="pointer-events-none relative flex flex-col gap-6 p-5 sm:p-6">
        {/* ヘッダー: ゴール色ラベル + ステータス + 操作 */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                className="inline-block max-w-full truncate rounded-md px-2.5 py-1 text-base leading-tight font-semibold text-white shadow-sm transition-opacity group-hover:opacity-90"
                style={{ backgroundColor: labelColor }}
              >
                {goal.name}
              </h3>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] uppercase",
                  statusCfg.chip,
                )}
              >
                {statusCfg.label}
              </span>
            </div>
            {goal.endDate ? (
              <p
                className={cn(
                  "mt-2 inline-flex items-center gap-1 text-sm",
                  urgency ? URGENCY_TEXT_CLASS[urgency] : "",
                )}
              >
                <PiCalendarDotsDuotone className="size-4" />
                {urgency === "overdue" && "期日超過 · "}
                {goal.startDate ? `${formatDate(goal.startDate)} 〜 ` : ""}
                {formatDate(goal.endDate)}
              </p>
            ) : (
              <p className="text-muted-foreground/60 mt-2 inline-flex items-center gap-1 text-sm">
                <PiCalendarDotsDuotone className="size-4" />
                期間未設定
              </p>
            )}
          </div>

          <div className="pointer-events-auto relative z-10 flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
            <Button variant="ghost" size="icon-sm" onClick={() => onEdit(goal)} aria-label="編集">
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
        </div>

        {/* メトリクス: 今週 / 累計 / 未完了 を均等な 3 カラムで */}
        <div className="border-border/60 grid grid-cols-3 gap-3 border-t pt-5">
          <Metric label="今週" value={`${weeklyPomodoroCount}`} unit="pomo" emphasized />
          <Metric
            label="累計"
            value={`${cumulativePomodoroCount}`}
            unit="pomo"
            sub={formatWorkMinutes(cumulativeWorkMinutes)}
          />
          <Metric label="未完了" value={`${todoTaskCount}`} unit="件" />
        </div>
      </div>
    </li>
  );
};

type MetricProps = {
  label: string;
  value: string;
  unit: string;
  sub?: string;
  emphasized?: boolean;
};

const Metric = ({ label, value, unit, sub, emphasized }: MetricProps) => (
  <div className="flex flex-col gap-1.5">
    <span className="text-muted-foreground text-xs font-semibold tracking-[0.1em] uppercase">
      {label}
    </span>
    <div className="flex items-baseline gap-1.5">
      <span
        className={cn(
          "text-foreground leading-none font-bold tabular-nums",
          emphasized ? "text-3xl" : "text-2xl",
        )}
      >
        {value}
      </span>
      <span className="text-muted-foreground text-sm font-medium">{unit}</span>
    </div>
    {sub ? (
      <span className="text-muted-foreground text-xs tabular-nums">{sub}</span>
    ) : (
      <span className="text-xs leading-none">&nbsp;</span>
    )}
  </div>
);
