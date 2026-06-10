import { PageHeader } from "@shared/components/shared/PageHeader";

import { CalendarDetailDrawer } from "./ui/CalendarDetailDrawer";
import { CalendarHeader } from "./ui/CalendarHeader";
import { MonthGrid } from "./ui/MonthGrid";

import type { CalendarTask } from "../shared/types";
import type { CalendarDrawerState } from "./ui/CalendarDetailDrawer";

export type CalendarPresenterProps = {
  monthAnchor: string;
  gridDates: string[];
  tasksByDate: Record<string, CalendarTask[]>;
  todayStr: string;
  onPrev: () => void;
  onNext: () => void;
  drawerState: CalendarDrawerState;
  onOpenTask: (task: CalendarTask, fromDateStr: string | null) => void;
  onOpenDay: (dateStr: string) => void;
  onCloseDrawer: () => void;
};

export const CalendarPresenter = ({
  monthAnchor,
  gridDates,
  tasksByDate,
  todayStr,
  onPrev,
  onNext,
  drawerState,
  onOpenTask,
  onOpenDay,
  onCloseDrawer,
}: CalendarPresenterProps) => {
  const handleOpenTaskFromCell = (task: CalendarTask): void => onOpenTask(task, null);

  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col px-3 py-3 sm:px-6 sm:py-4">
      <PageHeader
        englishLabel="Calendar"
        title="カレンダー"
        description="ひと月の計画と集中の実績をまとめて俯瞰しましょう。"
        action={<CalendarHeader monthAnchor={monthAnchor} onPrev={onPrev} onNext={onNext} />}
      />
      <MonthGrid
        monthAnchor={monthAnchor}
        gridDates={gridDates}
        tasksByDate={tasksByDate}
        todayStr={todayStr}
        onOpenTask={handleOpenTaskFromCell}
        onOpenDay={onOpenDay}
      />
      <CalendarDetailDrawer
        state={drawerState}
        tasksByDate={tasksByDate}
        onOpenTask={onOpenTask}
        onBackToDay={onOpenDay}
        onClose={onCloseDrawer}
      />
    </div>
  );
};
