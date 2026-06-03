import { cn } from "@shared/lib/utils";

import type { ReactNode } from "react";

type SegmentOption<T> = { value: T; label: string; count?: number };

type Props<T> = {
  value: T;
  onChange: (value: T) => void;
  options: SegmentOption<T>[];
};

export const SegmentControl = <T extends string>({
  value,
  onChange,
  options,
}: Props<T>): ReactNode => {
  return (
    <div className="bg-muted flex gap-1 rounded-xl p-1">
      {options.map((opt) => {
        const isActive = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-center text-sm font-medium transition-all",
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                  isActive ? "bg-muted text-foreground" : "bg-background/60 text-muted-foreground",
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
