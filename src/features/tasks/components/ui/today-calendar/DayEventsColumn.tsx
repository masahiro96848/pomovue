"use client";

import { useMemo } from "react";

import { HOUR_HEIGHT_PX, TIME_GRID, TOTAL_HOURS } from "../../../constants/time-grid";
import { assignTaskColumns } from "../../../lib/overlap-layout";

import { NowLine } from "./NowLine";
import { TaskBlock } from "./TaskBlock";

import type { KanbanTask } from "@features/tasks/types/kanban";

type Props = {
  dateStr: string;
  scheduledTasks: KanbanTask[];
  now: Date;
  showNowLine: boolean;
  onTaskClick: (task: KanbanTask) => void;
  onClickSlot: (dateStr: string, startHourMinute: string) => void;
  onMoveTask: (taskId: string, dateStr: string, startHourMinute: string) => void;
};

const computeStartHourMinuteFromClick = (offsetY: number): string => {
  const slotIndex = Math.max(0, Math.floor(offsetY / TIME_GRID.SLOT_HEIGHT_PX));
  const totalMinutes = slotIndex * TIME_GRID.SLOT_MINUTES + TIME_GRID.START_HOUR * 60;
  const hh = Math.floor(totalMinutes / 60)
    .toString()
    .padStart(2, "0");
  const mm = (totalMinutes % 60).toString().padStart(2, "0");
  return `${hh}:${mm}`;
};

export const DayEventsColumn = ({
  dateStr,
  scheduledTasks,
  now,
  showNowLine,
  onTaskClick,
  onClickSlot,
  onMoveTask,
}: Props) => {
  const hourBlocks = useMemo(() => Array.from({ length: TOTAL_HOURS }), []);
  const placedTasks = useMemo(() => assignTaskColumns(scheduledTasks), [scheduledTasks]);

  const handleClick = (event: React.MouseEvent<HTMLDivElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    const y = event.clientY - rect.top;
    onClickSlot(dateStr, computeStartHourMinuteFromClick(y));
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    const taskId = event.dataTransfer.getData("text/plain");
    if (!taskId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const y = event.clientY - rect.top;
    onMoveTask(taskId, dateStr, computeStartHourMinuteFromClick(y));
  };

  return (
    <div
      className="border-border relative cursor-pointer border-l"
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      role="presentation"
    >
      {hourBlocks.map((_, index) => (
        <div
          key={index}
          className="border-border hover:bg-primary/5 relative border-b transition-colors"
          style={{ height: `${HOUR_HEIGHT_PX}px` }}
        >
          <div
            className="border-border absolute inset-x-0 border-t border-dashed"
            style={{ top: `${TIME_GRID.SLOT_HEIGHT_PX}px` }}
            aria-hidden
          />
        </div>
      ))}

      {placedTasks.map(({ task, col, cols }) => (
        <TaskBlock key={task.id} task={task} col={col} cols={cols} onClick={onTaskClick} />
      ))}

      {showNowLine && <NowLine now={now} />}
    </div>
  );
};
