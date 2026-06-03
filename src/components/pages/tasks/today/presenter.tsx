import { DndContext } from "@dnd-kit/core";

import { CalendarHeader } from "./ui/CalendarHeader";
import { TimeGrid } from "./ui/TimeGrid";

import type { DragEndEvent, SensorDescriptor, SensorOptions } from "@dnd-kit/core";
import type { RefObject } from "react";
import type { CalendarViewMode } from "../shared/constants/time-grid";
import type { CalendarTask } from "../shared/types";

export type TasksPresenterProps = {
  scrollRef: RefObject<HTMLDivElement | null>;
  viewMode: CalendarViewMode;
  isTodayView: boolean;
  anchorDate: string;
  rangeLabel: string;
  scheduledTasks: CalendarTask[];
  sensors: SensorDescriptor<SensorOptions>[];
  onDragEnd: (event: DragEndEvent) => void;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  onPrev: () => void;
  onNext: () => void;
  onJumpToToday: () => void;
  onTaskClick: (task: CalendarTask) => void;
  onClickSlot: (dateStr: string, startHourMinute: string) => void;
};

export const TasksPresenter = ({
  scrollRef,
  viewMode,
  isTodayView,
  anchorDate,
  rangeLabel,
  scheduledTasks,
  sensors,
  onDragEnd,
  onChangeViewMode,
  onPrev,
  onNext,
  onJumpToToday,
  onTaskClick,
  onClickSlot,
}: TasksPresenterProps) => {
  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col">
      <div className="border-border flex items-center justify-between gap-3 border-b px-3 py-2 sm:px-6 sm:py-3">
        <CalendarHeader
          viewMode={viewMode}
          onChangeViewMode={onChangeViewMode}
          rangeLabel={rangeLabel}
          onPrev={onPrev}
          onNext={onNext}
          onJumpToToday={onJumpToToday}
        />
      </div>

      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(0,1fr)_380px]">
          <div ref={scrollRef} className="overflow-y-auto">
            {isTodayView ? (
              <div className="mx-auto w-full md:max-w-3xl">
                <TimeGrid
                  dateStr={anchorDate}
                  scheduledTasks={scheduledTasks}
                  onTaskClick={onTaskClick}
                  onClickSlot={onClickSlot}
                />
              </div>
            ) : (
              <div className="text-muted-foreground flex h-full items-center justify-center p-8 text-sm">
                3 日表示は近日公開予定です
              </div>
            )}
          </div>

          <aside className="border-border hidden border-l md:block">
            <div className="text-muted-foreground p-4 text-sm font-medium">
              インボックス（準備中）
            </div>
          </aside>
        </div>
      </DndContext>
    </div>
  );
};
