"use client";

import { DesktopView } from "./DesktopView";
import { MobileView } from "./MobileView";

import type { WeeklyColumn } from "../../../../hooks/useWeeklyKanban";
import type { DashboardTask, KanbanColumnId } from "../../../../types/dashboard";

type Props = {
  columns: WeeklyColumn[];
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
  onTaskClick: (task: DashboardTask) => void;
  onAddTask: (columnId: KanbanColumnId) => void;
  onToggleTaskStatus: (taskId: string) => void;
};

export function WeeklyKanbanBoard(props: Props) {
  return (
    <>
      <div className="sm:hidden">
        <MobileView {...props} />
      </div>
      <div className="hidden sm:block">
        <DesktopView {...props} />
      </div>
    </>
  );
}
