"use client";

import { PiPlusBold } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";

import type { KanbanViewMode } from "@features/tasks/types/kanban";

type Props = {
  viewMode: KanbanViewMode;
  onAddTask: () => void;
};

export const EmptyTasksBanner = ({ viewMode, onAddTask }: Props): React.ReactNode => {
  return (
    <div className="mb-4">
      <div className="border-border bg-card flex flex-col gap-3 rounded-xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-muted flex size-8 shrink-0 items-center justify-center rounded-lg">
            <PiPlusBold className="text-muted-foreground size-[18px]" />
          </div>
          <div className="min-w-0">
            <p className="text-foreground text-sm font-medium whitespace-nowrap">
              {viewMode === "today" ? "今日のタスクを追加しよう!" : "今週のタスクを追加しよう!"}
            </p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              タスクを追加してポモドーロで集中してみましょう
            </p>
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center">
          <Button size="sm" onClick={onAddTask}>
            <PiPlusBold className="size-4" />
            タスクを追加する
          </Button>
        </div>
      </div>
    </div>
  );
};
