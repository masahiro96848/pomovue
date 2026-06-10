import { DndContext } from "@dnd-kit/core";

import { ProgressSummary } from "./ui/ProgressSummary";
import { SupplyRail } from "./ui/SupplyRail";
import { WeekBoard } from "./ui/WeekBoard";

import type { DragEndEvent, SensorDescriptor, SensorOptions } from "@dnd-kit/core";
import type { WeekProgress } from "./shared/load";
import type { PlanGoal, PlanTask } from "./shared/task";

export type WeeklyPlannerPresenterProps = {
  sensors: SensorDescriptor<SensorOptions>[];
  onDragEnd: (event: DragEndEvent) => void;
  leftovers: PlanTask[];
  backlog: PlanTask[];
  goals: PlanGoal[];
  weekDates: string[];
  tasksByDate: Record<string, PlanTask[]>;
  todayStr: string;
  weekLabel: string;
  rangeLabel: string;
  canGoPrev: boolean;
  onPrev: () => void;
  onNext: () => void;
  progress: WeekProgress;
};

export const WeeklyPlannerPresenter = ({
  sensors,
  onDragEnd,
  leftovers,
  backlog,
  goals,
  weekDates,
  tasksByDate,
  todayStr,
  weekLabel,
  rangeLabel,
  canGoPrev,
  onPrev,
  onNext,
  progress,
}: WeeklyPlannerPresenterProps) => {
  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd}>
      <div className="border-border bg-background flex min-h-0 flex-1 overflow-hidden rounded-xl border">
        <SupplyRail leftovers={leftovers} backlog={backlog} goals={goals} />

        <div className="flex min-h-0 flex-1 flex-col">
          <ProgressSummary progress={progress} />
          <WeekBoard
            weekDates={weekDates}
            tasksByDate={tasksByDate}
            todayStr={todayStr}
            weekLabel={weekLabel}
            rangeLabel={rangeLabel}
            canGoPrev={canGoPrev}
            onPrev={onPrev}
            onNext={onNext}
          />
        </div>
      </div>
    </DndContext>
  );
};
