import { useEffect, useRef } from "react";
import { PiCaretLeftBold, PiCaretRightBold } from "react-icons/pi";

import { DAY_LABELS_JA, isWeekend } from "@shared/lib/date";

import { getDayCapacity } from "../shared/capacity";
import { getTaskEstimate } from "../shared/load";

import { DayColumn } from "./DayColumn";

import type { PlanTask } from "../shared/task";

type Props = {
  // 供給レール。スクロールコンテナの内側に sticky で固定する
  //（ドラッグ元をコンテナの子孫にすることで dnd-kit の autoScroll を効かせるため）
  rail: React.ReactNode;
  weekDates: string[];
  tasksByDate: Record<string, PlanTask[]>;
  todayStr: string;
  weekLabel: string;
  rangeLabel: string;
  canGoPrev: boolean;
  onPrev: () => void;
  onNext: () => void;
};

const sumLoad = (tasks: PlanTask[]): number =>
  tasks.reduce((total, task) => total + getTaskEstimate(task), 0);

const NavButton = ({
  onClick,
  disabled,
  children,
  label,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  label: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={label}
    className="text-muted-foreground border-border bg-card hover:border-primary/40 hover:text-primary flex size-7 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-30"
  >
    {children}
  </button>
);

export const WeekBoard = ({
  rail,
  weekDates,
  tasksByDate,
  todayStr,
  weekLabel,
  rangeLabel,
  canGoPrev,
  onPrev,
  onNext,
}: Props) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // 今日を含む週を表示したら、今日の列が見える位置まで自動スクロールする
  //（固定幅 + 横スクロール化で今日が画面外に隠れることがあるため）
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    if (!weekDates.includes(todayStr)) return;
    const todayColumn = container.querySelector(`[data-date="${todayStr}"]`);
    todayColumn?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [weekDates, todayStr]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 px-4 py-2">
        {weekLabel && (
          <span className="bg-primary/10 text-primary rounded-full px-2.5 py-0.5 text-xs font-bold">
            {weekLabel}
          </span>
        )}
        <span className="text-sm font-semibold tabular-nums">{rangeLabel}</span>
        <div className="ml-auto flex items-center gap-1">
          <NavButton onClick={onPrev} disabled={!canGoPrev} label="前の週">
            <PiCaretLeftBold className="size-4" />
          </NavButton>
          <NavButton onClick={onNext} label="次の週">
            <PiCaretRightBold className="size-4" />
          </NavButton>
        </div>
      </div>

      {/* 各列は最小 176px を確保し、収まらない幅では横スクロール。
          レールはこのスクロールコンテナの内側に sticky left-0 で固定（Trello 型）。
          ドラッグ元がコンテナの子孫になるため、dnd-kit 標準の autoScroll が
          端へのドラッグでコンテナを自動スクロールし、画面外の日へもドロップできる。 */}
      <div
        ref={scrollContainerRef}
        className="border-border mx-4 mb-4 flex min-h-0 flex-1 overflow-x-auto rounded-xl border"
      >
        <div className="sticky left-0 z-20 h-full flex-shrink-0">{rail}</div>
        <div className="grid h-full min-w-[1232px] flex-1 grid-cols-7">
          {weekDates.map((dateStr) => {
            const dow = new Date(`${dateStr}T00:00:00`).getDay();
            const tasks = tasksByDate[dateStr] ?? [];
            return (
              <DayColumn
                key={dateStr}
                dateStr={dateStr}
                dayLabel={DAY_LABELS_JA[dow] ?? ""}
                dayOfMonth={Number(dateStr.slice(8, 10))}
                tasks={tasks}
                load={sumLoad(tasks)}
                capacity={getDayCapacity(dateStr)}
                isToday={dateStr === todayStr}
                isWeekend={isWeekend(dow)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
