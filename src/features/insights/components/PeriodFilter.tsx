import { cn } from "@lib/utils";

import type { InsightPeriod } from "../types";

type PeriodFilterProps = {
  value: InsightPeriod;
  onChange: (period: InsightPeriod) => void;
};

const PERIODS: { value: InsightPeriod; label: string }[] = [
  { value: "1m", label: "1ヶ月" },
  { value: "3m", label: "3ヶ月" },
  { value: "all", label: "全期間" },
];

export function PeriodFilter({ value, onChange }: PeriodFilterProps) {
  return (
    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
      {PERIODS.map(({ value: v, label }) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-all",
            value === v
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
