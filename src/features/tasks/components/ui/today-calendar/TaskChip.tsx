"use client";

import { cn } from "@shared/lib/utils";

type Props = {
  title: string;
  pomoCount?: number | null;
  highPriority?: boolean;
  className?: string;
  onClick?: () => void;
};

export const TaskChip = ({ title, pomoCount, highPriority, className, onClick }: Props) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "border-border bg-card hover:bg-muted my-0.5 flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
        className,
      )}
    >
      <span className="min-w-0 flex-1 truncate">{title}</span>
      {highPriority && (
        <span className="bg-primary rounded px-1.5 py-px text-[9px] font-extrabold text-white">
          高
        </span>
      )}
      {pomoCount !== null && pomoCount !== undefined && pomoCount > 0 && (
        <span className="text-muted-foreground text-[10px] font-semibold">{pomoCount}p</span>
      )}
    </button>
  );
};
