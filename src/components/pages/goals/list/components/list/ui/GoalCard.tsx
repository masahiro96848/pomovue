import { PiCalendarDotsDuotone, PiPencilSimpleBold, PiTrashBold } from "react-icons/pi";
import { Link } from "react-router";

import { Button } from "@shared/components/ui/Button";
import { formatDate } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import {
  DEFAULT_GOAL_COLOR,
  STATUS_CONFIG,
  getEndDateUrgency,
} from "@/components/pages/goals/shared/lib/goal-display";

import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];

type Props = {
  goal: Goal;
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

  return (
    <li className="border-border bg-card hover:border-foreground/15 relative overflow-hidden rounded-2xl border transition-all hover:shadow-sm">
      <Link
        to={`/goals/${goal.id}`}
        className="absolute inset-0 z-0"
        aria-label={`${goal.name} の詳細を見る`}
      />
      <div className="pointer-events-none flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                className="inline-block max-w-full truncate rounded-md px-2.5 py-1 text-base leading-tight font-semibold text-white shadow-sm"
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

            {goal.description ? (
              <p className="text-muted-foreground mt-2 line-clamp-2 text-sm leading-relaxed">
                {goal.description}
              </p>
            ) : null}
          </div>

          <div className="pointer-events-auto relative z-10 flex shrink-0 items-center gap-0.5">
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
      </div>
    </li>
  );
};
