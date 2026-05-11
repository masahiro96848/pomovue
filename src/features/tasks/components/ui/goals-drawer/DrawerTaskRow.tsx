"use client";

import { useCallback, useRef, useState } from "react";

import { DAY_LABELS_JA } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import { WeekDayPicker } from "./WeekDayPicker";

import type { GoalTreeTask } from "../../../types/goal-tree";

type Props = {
  task: GoalTreeTask;
  onAddToWeek: (taskId: string, dateStr: string) => void;
};

const formatScheduledLabel = (dateStr: string): string => {
  const d = new Date(dateStr + "T00:00:00");
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const dayLabel = DAY_LABELS_JA[d.getDay()] ?? "";
  return `${m}/${day}(${dayLabel})`;
};

export const DrawerTaskRow = ({ task, onAddToWeek }: Props) => {
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  const handleOpenPicker = useCallback(() => {
    if (buttonRef.current) {
      setAnchorRect(buttonRef.current.getBoundingClientRect());
    }
    setPickerOpen(true);
  }, []);

  const handleSelect = useCallback(
    (dateStr: string) => {
      onAddToWeek(task.id, dateStr);
      setPickerOpen(false);
    },
    [task.id, onAddToWeek],
  );

  const handleClosePicker = useCallback(() => {
    setPickerOpen(false);
  }, []);

  return (
    <div className="group flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-white/[0.03]">
      <span className="text-foreground flex-1 truncate text-sm">
        {task.priority === "high" && (
          <span className="mr-1 inline-block size-1.5 rounded-full bg-orange-400 align-middle" />
        )}
        {task.title}
      </span>

      {task.scheduledDate ? (
        <span className="bg-muted text-muted-foreground rounded px-2 py-0.5 text-xs">
          {formatScheduledLabel(task.scheduledDate)}
        </span>
      ) : (
        <button
          ref={buttonRef}
          type="button"
          onClick={handleOpenPicker}
          className={cn(
            "text-accent hover:bg-accent/10 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-all",
            "opacity-0 group-hover:opacity-100",
          )}
        >
          + Week
        </button>
      )}

      {pickerOpen && (
        <WeekDayPicker
          anchorRect={anchorRect}
          onSelect={handleSelect}
          onClose={handleClosePicker}
        />
      )}
    </div>
  );
};
