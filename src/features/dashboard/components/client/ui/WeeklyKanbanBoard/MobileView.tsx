"use client";

import { useCallback, useState } from "react";
import { PiCaretLeftBold, PiCaretRightBold, PiPlusBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { COLUMN_ID } from "../../../../constants";
import { KanbanCard } from "../KanbanCard";

import type { WeeklyColumn } from "../../../../hooks/useWeeklyKanban";
import type { DashboardTask, KanbanColumnId } from "../../../../types/dashboard";

type Props = {
  columns: WeeklyColumn[];
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
  onTaskClick: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
};

function MobileTabBar({
  columns,
  activeIndex,
  onSelect,
}: {
  columns: WeeklyColumn[];
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto">
      {columns.map((col, i) => {
        const isActive = i === activeIndex;
        let shortLabel = col.label;
        if (col.id === COLUMN_ID.UNASSIGNED) shortLabel = "未割当";
        else if (col.id === COLUMN_ID.DONE) shortLabel = "完了";
        else if (col.isToday) shortLabel = "今日";
        else {
          const match = col.label.match(/^(.+?)（/);
          if (match?.[1]) shortLabel = match[1];
        }

        return (
          <button
            key={col.id}
            type="button"
            onClick={() => onSelect(i)}
            className={cn(
              "relative flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
              isActive
                ? col.isToday
                  ? "bg-primary text-white"
                  : "bg-foreground text-background"
                : "bg-muted/60 text-muted-foreground",
            )}
          >
            <span>{shortLabel}</span>
            {col.tasks.length > 0 && (
              <span
                className={cn(
                  "min-w-[18px] rounded-full px-1 text-center text-xs font-bold",
                  isActive ? "bg-white/20" : "bg-foreground/10",
                )}
              >
                {col.tasks.length}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function MoveToBar({
  task,
  targets,
  onMove,
}: {
  task: DashboardTask;
  targets: WeeklyColumn[];
  onMove: (taskId: string, toColumn: KanbanColumnId) => void;
}) {
  const [open, setOpen] = useState<boolean>(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hover:text-foreground self-end px-2 py-1 text-xs transition-colors"
      >
        移動...
      </button>
    );
  }

  return (
    <div className="flex flex-wrap gap-1 px-1 pb-1">
      {targets.map((t) => {
        let targetLabel = t.label;
        if (t.id === COLUMN_ID.UNASSIGNED) targetLabel = "未割当";
        else if (t.id === COLUMN_ID.DONE) targetLabel = "完了";
        else {
          const match = t.label.match(/^(.+?)（/);
          if (match?.[1]) targetLabel = match[1];
        }
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              onMove(task.id, t.id);
              setOpen(false);
            }}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
              t.isToday
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground hover:bg-muted/80",
            )}
          >
            {targetLabel}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="text-muted-foreground px-2 py-1.5 text-xs"
      >
        ✕
      </button>
    </div>
  );
}

function MobileColumnContent({
  column,
  columns,
  onTaskClick,
  onAddTask,
  onToggleTaskStatus,
  onMoveTask,
}: {
  column: WeeklyColumn;
  columns: WeeklyColumn[];
  onTaskClick: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
}) {
  const moveTargets = columns.filter((c) => c.id !== column.id);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-between py-2">
        <h3 className="text-base font-bold">
          {column.label}
          <span className="text-muted-foreground ml-2 text-sm font-normal">
            {column.tasks.length}件
          </span>
        </h3>
        {column.id === COLUMN_ID.UNASSIGNED && (
          <button
            type="button"
            onClick={() => onAddTask(column.id)}
            className="text-primary flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm font-medium"
          >
            <PiPlusBold className="size-4" />
            追加
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2">
        {column.tasks.length === 0 ? (
          <div className="text-muted-foreground/50 flex flex-1 items-center justify-center rounded-xl border border-dashed py-12 text-sm">
            タスクなし
          </div>
        ) : (
          column.tasks.map((task) => (
            <div key={task.id} className="flex flex-col gap-1">
              <KanbanCard
                task={task}
                compact={false}
                sortable={false}
                onEdit={onTaskClick}
                onToggleStatus={onToggleTaskStatus}
              />
              <MoveToBar task={task} targets={moveTargets} onMove={onMoveTask} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function MobileView({
  columns,
  onMoveTask,
  onTaskClick,
  onAddTask,
  onToggleTaskStatus,
}: Props) {
  const todayIndex = columns.findIndex((c) => c.isToday);
  const [activeIndex, setActiveIndex] = useState<number>(todayIndex >= 0 ? todayIndex : 0);

  const goTo = useCallback(
    (dir: -1 | 1) => {
      setActiveIndex((i) => {
        const next = i + dir;
        if (next < 0 || next >= columns.length) return i;
        return next;
      });
    },
    [columns.length],
  );

  const activeColumn = columns[activeIndex];
  if (!activeColumn) return null;

  return (
    <div className="flex flex-col gap-3">
      <MobileTabBar columns={columns} activeIndex={activeIndex} onSelect={setActiveIndex} />

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => goTo(-1)}
          disabled={activeIndex === 0}
          className="text-muted-foreground flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm transition-opacity disabled:opacity-30"
        >
          <PiCaretLeftBold className="size-4" />
          {activeIndex > 0 ? (columns[activeIndex - 1]?.label.split("（")[0] ?? "") : ""}
        </button>
        <button
          type="button"
          onClick={() => goTo(1)}
          disabled={activeIndex === columns.length - 1}
          className="text-muted-foreground flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm transition-opacity disabled:opacity-30"
        >
          {activeIndex < columns.length - 1
            ? (columns[activeIndex + 1]?.label.split("（")[0] ?? "")
            : ""}
          <PiCaretRightBold className="size-4" />
        </button>
      </div>

      <MobileColumnContent
        column={activeColumn}
        columns={columns}
        onTaskClick={onTaskClick}
        onAddTask={onAddTask}
        onToggleTaskStatus={onToggleTaskStatus}
        onMoveTask={onMoveTask}
      />
    </div>
  );
}
