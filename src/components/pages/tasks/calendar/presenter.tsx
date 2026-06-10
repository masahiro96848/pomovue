import { CalendarHeader } from "./ui/CalendarHeader";
import { MonthGrid } from "./ui/MonthGrid";

import type { CalendarTask } from "../shared/types";

export type CalendarPresenterProps = {
  monthAnchor: string;
  gridDates: string[];
  tasksByDate: Record<string, CalendarTask[]>;
  todayStr: string;
  onPrev: () => void;
  onNext: () => void;
  onJumpToToday: () => void;
};

export const CalendarPresenter = ({
  monthAnchor,
  gridDates,
  tasksByDate,
  todayStr,
  onPrev,
  onNext,
  onJumpToToday,
}: CalendarPresenterProps) => (
  <div className="mx-auto flex h-full w-full max-w-7xl flex-col px-3 py-3 sm:px-6 sm:py-4">
    <div className="pb-3">
      <CalendarHeader
        monthAnchor={monthAnchor}
        onPrev={onPrev}
        onNext={onNext}
        onJumpToToday={onJumpToToday}
      />
    </div>
    <MonthGrid
      monthAnchor={monthAnchor}
      gridDates={gridDates}
      tasksByDate={tasksByDate}
      todayStr={todayStr}
    />
  </div>
);
