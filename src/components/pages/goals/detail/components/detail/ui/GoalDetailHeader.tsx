import { PiCalendarDotsDuotone, PiPencilSimpleBold, PiTrashBold } from "react-icons/pi";

import { formatDate } from "@shared/lib/date";

import {
  DEFAULT_GOAL_COLOR,
  STATUS_CONFIG,
  getEndDateUrgency,
} from "@/components/pages/goals/shared/lib/goal-display";

import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];

type Props = {
  goal: Goal;
  doneCount: number;
  totalCount: number;
  isTasksReady: boolean;
  onEdit: () => void;
  onDelete: () => void;
};

const ACTION_BUTTON_CLASS =
  "inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-sm transition-colors";

export const GoalDetailHeader = ({
  goal,
  doneCount,
  totalCount,
  isTasksReady,
  onEdit,
  onDelete,
}: Props) => {
  const color = goal.color ?? DEFAULT_GOAL_COLOR;
  const urgency = goal.endDate ? getEndDateUrgency(goal.endDate) : null;
  const progress = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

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
        {/* 上段: ステータス + 編集/削除 */}
        <div className="flex items-start justify-between gap-3">
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase backdrop-blur-sm">
            {STATUS_CONFIG[goal.status].label}
          </span>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onEdit}
              className={`${ACTION_BUTTON_CLASS} hover:bg-white/25`}
            >
              <PiPencilSimpleBold className="size-4" />
              編集
            </button>
            <button
              type="button"
              onClick={onDelete}
              className={`${ACTION_BUTTON_CLASS} hover:border-white/50 hover:bg-red-500/40`}
            >
              <PiTrashBold className="size-4" />
              削除
            </button>
          </div>
        </div>

        {/* 中段: ゴール名 + 説明 + 期間 */}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl leading-tight font-bold tracking-tight drop-shadow-sm sm:text-3xl">
            {goal.name}
          </h1>
          {goal.description && (
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-white/85 sm:text-base">
              {goal.description}
            </p>
          )}
          {goal.endDate ? (
            <p className="mt-1 inline-flex items-center gap-2 text-base font-medium text-white/90 sm:text-lg">
              <PiCalendarDotsDuotone className="size-5" />
              {urgency === "overdue" && "期日超過 · "}
              {goal.startDate ? `${formatDate(goal.startDate)} 〜 ` : ""}
              {formatDate(goal.endDate)}
            </p>
          ) : (
            <p className="mt-1 inline-flex items-center gap-2 text-base text-white/70 sm:text-lg">
              <PiCalendarDotsDuotone className="size-5" />
              期間未設定
            </p>
          )}
        </div>

        {/* 下段: メトリクス（タスク進捗） */}
        <div className="grid grid-cols-2 gap-4 border-t border-white/20 pt-5 sm:gap-6 sm:pt-6">
          <Metric
            label="完了タスク"
            value={isTasksReady ? `${doneCount} / ${totalCount}` : "—"}
            unit="tasks"
          />
          <Metric label="進捗" value={isTasksReady ? `${progress}` : "—"} unit="%" />
        </div>
      </div>
    </section>
  );
};

type MetricProps = {
  label: string;
  value: string;
  unit?: string;
};

const Metric = ({ label, value, unit }: MetricProps) => (
  <div className="flex flex-col gap-2">
    <span className="text-sm font-semibold tracking-[0.1em] text-white/80 sm:text-base">
      {label}
    </span>
    <div className="flex items-baseline gap-2">
      <span className="text-3xl leading-none font-bold tabular-nums drop-shadow-sm sm:text-4xl">
        {value}
      </span>
      {unit && <span className="text-base font-medium text-white/80 sm:text-lg">{unit}</span>}
    </div>
  </div>
);
