import Link from "next/link";
import { PiCaretRight } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { WeeklyReview } from "../../types/review";

type ReviewCardProps = {
  review: WeeklyReview;
};

const DAY_OF_WEEK = ["日", "月", "火", "水", "木", "金", "土"] as const;

function formatShortDate(dateStr: string) {
  const d = new Date(dateStr);
  const day = DAY_OF_WEEK[d.getDay()];
  return `${d.getMonth() + 1}/${d.getDate()}(${day})`;
}

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
}

export function ReviewCard({ review }: ReviewCardProps) {
  const startStr = formatShortDate(review.weekStartDate);
  const endStr = formatShortDate(review.weekEndDate);
  const diff = review.pomodoroCount - review.prevPomodoroCount;

  return (
    <li>
      <Link
        href={`/review/${review.id}`}
        className="group hover:bg-muted/40 flex items-center gap-4 px-4 py-4 transition-colors duration-150 sm:px-5"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-foreground group-hover:text-primary text-[15px] font-semibold transition-colors">
              {startStr} 〜 {endStr}
            </h3>
            <div className="flex shrink-0 items-center gap-2">
              <span className="bg-primary/15 text-primary inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                x{review.pomodoroCount}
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
                  "text-[11px] font-medium tabular-nums",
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
}
