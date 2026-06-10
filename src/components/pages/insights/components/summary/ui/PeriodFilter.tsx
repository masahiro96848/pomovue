import { cn } from "@shared/lib/utils";

import { REPORT_PERIODS } from "../../../shared/period";

import type { ReportPeriod } from "../../../shared/period";

type Props = {
  period: ReportPeriod;
  onChange: (period: ReportPeriod) => void;
};

export const PeriodFilter = ({ period, onChange }: Props) => (
  <div className="border-border bg-card inline-flex gap-1 rounded-full border p-1">
    {REPORT_PERIODS.map((option) => (
      <button
        key={option.value}
        type="button"
        onClick={() => onChange(option.value)}
        className={cn(
          "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors",
          option.value === period
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);
