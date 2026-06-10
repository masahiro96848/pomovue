import { DndContext } from "@dnd-kit/core";

import { CalendarHeader } from "./ui/CalendarHeader";
import { DaysGrid } from "./ui/DaysGrid";
import { InboxPanel } from "./ui/InboxPanel";
import { TodayList } from "./ui/TodayList";
import { WeeklyGoalBanner } from "./ui/WeeklyGoalBanner";

import type { DragEndEvent, SensorDescriptor, SensorOptions } from "@dnd-kit/core";
import type { components } from "@external/api-client/generated/types";
import type { RefObject } from "react";
import type { CalendarViewMode } from "../shared/constants/time-grid";
import type { CalendarTask } from "../shared/types";

type WeeklyGoal = components["schemas"]["InsightsWeeklyGoal"];

export type TasksPresenterProps = {
  scrollRef: RefObject<HTMLDivElement | null>;
  viewMode: CalendarViewMode;
  isTodayView: boolean;
  visibleDates: string[];
  todayStr: string;
  rangeLabel: string;
  currentStreak: number;
  scheduledTasks: CalendarTask[];
  todayListTasks: CalendarTask[];
  sensors: SensorDescriptor<SensorOptions>[];
  onDragEnd: (event: DragEndEvent) => void;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  onPrev: () => void;
  onNext: () => void;
  onJumpToToday: () => void;
  onTaskClick: (task: CalendarTask) => void;
  onClickSlot: (dateStr: string, startHourMinute: string) => void;
  inboxTasks: CalendarTask[];
  onInboxTaskClick: (task: CalendarTask) => void;
  onAddInboxTask: () => void;
  weeklyGoal: WeeklyGoal;
  isBannerOpen: boolean;
  onToggleBanner: () => void;
};

export const TasksPresenter = ({
  scrollRef,
  viewMode,
  isTodayView,
  visibleDates,
  todayStr,
  rangeLabel,
  currentStreak,
  scheduledTasks,
  todayListTasks,
  sensors,
  onDragEnd,
  onChangeViewMode,
  onPrev,
  onNext,
  onJumpToToday,
  onTaskClick,
  onClickSlot,
  inboxTasks,
  onInboxTaskClick,
  onAddInboxTask,
  weeklyGoal,
  isBannerOpen,
  onToggleBanner,
}: TasksPresenterProps) => {
  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col">
      <div className="border-border flex items-center justify-between gap-3 border-b px-3 py-2 sm:px-6 sm:py-3">
        <CalendarHeader
          viewMode={viewMode}
          onChangeViewMode={onChangeViewMode}
          rangeLabel={rangeLabel}
          currentStreak={currentStreak}
          onPrev={onPrev}
          onNext={onNext}
          onJumpToToday={onJumpToToday}
        />
      </div>

      <WeeklyGoalBanner weeklyGoal={weeklyGoal} isOpen={isBannerOpen} onToggle={onToggleBanner} />

      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(0,1fr)_360px]">
          <div ref={scrollRef} className="overflow-y-auto">
            <details className="border-border group border-b md:hidden">
              <summary className="text-muted-foreground hover:bg-muted/40 flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm font-semibold select-none">
                インボックス
                <span className="bg-muted rounded-full px-2 py-0.5 text-xs tabular-nums">
                  {inboxTasks.length}
                </span>
              </summary>
              <InboxPanel
                tasks={inboxTasks}
                idPrefix="inbox-mobile"
                onTaskClick={onInboxTaskClick}
                onAddTask={onAddInboxTask}
              />
            </details>

            <div className={isTodayView ? "mx-auto w-full md:max-w-3xl" : "w-full"}>
              {isTodayView && <TodayList tasks={todayListTasks} onTaskClick={onInboxTaskClick} />}
              <DaysGrid
                dates={visibleDates}
                todayStr={todayStr}
                scheduledTasks={scheduledTasks}
                onTaskClick={onTaskClick}
                onClickSlot={onClickSlot}
              />
            </div>
          </div>

          <aside className="border-border hidden border-l md:block">
            <InboxPanel
              tasks={inboxTasks}
              idPrefix="inbox-desktop"
              onTaskClick={onInboxTaskClick}
              onAddTask={onAddInboxTask}
            />
          </aside>
        </div>
      </DndContext>
    </div>
  );
};
