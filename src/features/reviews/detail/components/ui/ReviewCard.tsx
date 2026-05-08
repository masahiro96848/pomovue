import Link from "next/link";
import { PiCaretRight, PiTimerDuotone } from "react-icons/pi";

import { formatMinutes, formatShortDateWithDay } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import type { WeeklyReview } from "../../types/review";

type ReviewCardProps = {
  review: WeeklyReview;
};

export const ReviewCard = ({ review }: ReviewCardProps) => {
  const startStr = formatShortDateWithDay(review.weekStartDate);
  const endStr = formatShortDateWithDay(review.weekEndDate);
  const diff = review.pomodoroCount - review.prevPomodoroCount;

  return (
    <li>
      <Link
        href={`/review/${review.id}`}
        className="group hover:bg-muted/40 flex items-center gap-4 px-4 py-4 transition-colors duration-150 sm:px-5"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-foreground group-hover:text-primary text-base font-semibold transition-colors">
              {startStr} 〜 {endStr}
            </h3>
            <div className="flex shrink-0 items-center gap-2">
              <span className="bg-primary/15 text-primary inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                <PiTimerDuotone className="size-3.5" />
                {review.pomodoroCount}回
              </span>
              <span className="text-muted-foreground text-xs tabular-nums">
                {formatMinutes(review.totalMinutes)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {review.prevPomodoroCount > 0 && (
              <span
                className={cn(
                  "text-xs font-medium tabular-nums",
                  diff > 0
                    ? "text-primary"
                    : diff < 0
                      ? "text-destructive"
                      : "text-muted-foreground",
                )}
              >
                前週比 {diff > 0 ? "↑" : diff < 0 ? "↓" : "→"} {diff !== 0 ? Math.abs(diff) : "±0"}
              </span>
            )}
          </div>
        </div>
        <PiCaretRight className="text-muted-foreground/40 group-hover:text-foreground size-4 shrink-0 transition-colors" />
      </Link>
    </li>
  );
};
