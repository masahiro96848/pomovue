"use client";

import { cn } from "@shared/lib/utils";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export const PriorityToggle = ({ checked, onChange }: Props): React.ReactNode => {
  return (
    <button
      type="button"
      className="flex cursor-pointer items-center justify-between select-none"
      onClick={() => onChange(!checked)}
    >
      <span className="text-sm font-medium">重要なタスクにする</span>
      <span
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200",
          checked ? "bg-amber-500" : "bg-muted-foreground/30",
        )}
      >
        <span
          className={cn(
            "inline-block size-4 rounded-full bg-white shadow-sm transition-transform duration-200",
            checked ? "translate-x-6" : "translate-x-1",
          )}
        />
      </span>
    </button>
  );
};
