"use client";

import { DesktopView } from "./DesktopView";
import { MobileView } from "./MobileView";

import type { WeeklyColumn } from "../../../../hooks/useWeeklyKanban";
import type { KanbanColumnId, KanbanTask } from "../../../../types/kanban";

type Props = {
  columns: WeeklyColumn[];
  onMoveTask: (taskId: string, toColumn: KanbanColumnId) => void;
  onTaskClick: (task: KanbanTask) => void;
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
