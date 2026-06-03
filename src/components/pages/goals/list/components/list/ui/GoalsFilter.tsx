import { cn } from "@shared/lib/utils";

import type { components } from "@external/api-client/generated/types";

type GoalStatus = components["schemas"]["GoalStatus"];

export type FilterStatus = GoalStatus | "all";
export type FilterCounts = Record<FilterStatus, number>;

type Props = {
  value: FilterStatus;
  counts: FilterCounts;
  onChange: (status: FilterStatus) => void;
};

const FILTERS: { value: FilterStatus; label: string }[] = [
  { value: "active", label: "進行中" },
  { value: "completed", label: "完了" },
  { value: "archived", label: "アーカイブ" },
  { value: "all", label: "すべて" },
];

const MOBILE_FILTERS: { value: FilterStatus; label: string }[] = [
  { value: "active", label: "進行中" },
  { value: "completed", label: "完了" },
];

export const GoalsFilter = ({ value, counts, onChange }: Props) => (
  <>
    <div className="sm:hidden">
      <div className="grid grid-cols-2 gap-2">
        {MOBILE_FILTERS.map(({ value: optValue, label }) => {
          const isActive = value === optValue;
          return (
            <button
              key={optValue}
              type="button"
              onClick={() => onChange(optValue)}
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
                {counts[optValue]}
              </span>
            </button>
          );
        })}
      </div>
    </div>

    <div className="hidden items-center gap-2 sm:flex">
      {FILTERS.map(({ value: optValue, label }) => {
        const isActive = value === optValue;
        return (
          <button
            key={optValue}
            type="button"
            onClick={() => onChange(optValue)}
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
              {counts[optValue]}
            </span>
          </button>
        );
      })}
    </div>
  </>
);
