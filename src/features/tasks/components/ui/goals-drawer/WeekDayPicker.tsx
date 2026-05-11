"use client";

import { useEffect, useRef } from "react";

import { DAY_LABELS_JA, getMonday, toDateString } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

type Props = {
  anchorRect: DOMRect | null;
  onSelect: (dateStr: string) => void;
  onClose: () => void;
};

type DayItem = {
  label: string;
  dateStr: string;
  day: number;
  isToday: boolean;
};

const buildWeekDays = (): DayItem[] => {
  const today = new Date();
  const monday = getMonday(today);
  const items: DayItem[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    items.push({
      label: DAY_LABELS_JA[d.getDay()] ?? "",
      dateStr: toDateString(d),
      day: d.getDate(),
      isToday: toDateString(d) === toDateString(today),
    });
  }

  return items;
};

export const WeekDayPicker = ({ anchorRect, onSelect, onClose }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const days = buildWeekDays();

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [onClose]);

  if (!anchorRect) return null;

  const top = anchorRect.bottom + 8;
  const left = Math.min(anchorRect.left, window.innerWidth - 280);

  return (
    <div
      ref={ref}
      className="bg-card border-border fixed z-[60] w-[260px] rounded-xl border p-3 shadow-2xl"
      style={{ top, left }}
    >
      <div className="text-muted-foreground mb-2 text-xs font-medium">追加する曜日を選択</div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((item) => (
          <button
            key={item.dateStr}
            type="button"
            onClick={() => onSelect(item.dateStr)}
            className={cn(
              "flex flex-col items-center rounded-lg px-1 py-2 text-xs transition-colors",
              item.isToday
                ? "bg-accent text-white"
                : "text-foreground hover:bg-accent/15 hover:text-accent",
            )}
          >
            <span className={cn("text-[10px]", !item.isToday && "text-muted-foreground")}>
              {item.label}
            </span>
            <span className="mt-0.5 font-medium">{item.day}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
