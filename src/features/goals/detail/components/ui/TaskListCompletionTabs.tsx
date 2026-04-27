"use client";

import { cn } from "@shared/lib/utils";

export type CompletionTab = "todo" | "in_progress" | "done";

type Props = {
  value: CompletionTab;
  onChange: (tab: CompletionTab) => void;
  todoCount: number;
  inProgressCount: number;
  doneCount: number;
};

export function TaskListCompletionTabs({
  value,
  onChange,
  todoCount,
  inProgressCount,
  doneCount,
}: Props) {
  const tabs: { value: CompletionTab; label: string; count: number }[] = [
    { value: "todo", label: "未完了", count: todoCount },
    { value: "in_progress", label: "進行中", count: inProgressCount },
    { value: "done", label: "完了", count: doneCount },
  ];

  return (
    <div className="bg-muted flex gap-1 rounded-xl p-1">
      {tabs.map((tab) => {
        const isActive = value === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span>{tab.label}</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                isActive ? "bg-muted text-foreground" : "bg-background/60 text-muted-foreground",
              )}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
