import { PiTimerBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { CSSProperties } from "react";
import type { CalendarTask } from "../../shared/types";

type Props = {
  dateStr: string;
  dayOfMonth: number;
  tasks: CalendarTask[];
  isToday: boolean;
  isCurrentMonth: boolean;
  isWeekend: boolean;
  onOpenTask: (task: CalendarTask) => void;
  onOpenDay: (dateStr: string) => void;
};

const MAX_VISIBLE = 3;

// ゴール色を面で使うチップ（/plan のカードと同じ color-mix ティント）
const chipStyleFor = (goalColor: string | null): CSSProperties =>
  goalColor
    ? {
        backgroundColor: `color-mix(in srgb, ${goalColor} 16%, var(--color-card))`,
        borderColor: `color-mix(in srgb, ${goalColor} 36%, transparent)`,
      }
    : {};

const getDayNumberClass = (isToday: boolean, isCurrentMonth: boolean): string => {
  if (isToday)
    return "bg-primary text-primary-foreground flex size-5 items-center justify-center rounded-full";
  if (isCurrentMonth) return "text-foreground";
  return "text-muted-foreground/40";
};

const getCellToneClass = (
  isToday: boolean,
  isCurrentMonth: boolean,
  isWeekend: boolean,
): string => {
  if (isToday) return "bg-primary/5";
  if (!isCurrentMonth) return "bg-muted/50";
  if (isWeekend) return "bg-muted/15";
  return "";
};

const CellTaskChip = ({
  task,
  isCurrentMonth,
  onOpenTask,
}: {
  task: CalendarTask;
  isCurrentMonth: boolean;
  onOpenTask: (task: CalendarTask) => void;
}) => {
  const isDone = task.status === "done";
  const handleClick = (): void => onOpenTask(task);

  return (
    <button
      type="button"
      onClick={handleClick}
      title={task.title}
      style={chipStyleFor(task.goal?.color ?? null)}
      className={cn(
        "border-border/60 bg-card flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-left text-[10px] leading-tight transition-transform active:scale-[0.98]",
        isDone && "opacity-50",
        !isCurrentMonth && "opacity-60",
      )}
    >
      <span
        className={cn(
          "text-foreground min-w-0 flex-1 truncate font-semibold",
          isDone && "text-muted-foreground line-through",
        )}
      >
        {task.title}
      </span>
    </button>
  );
};

export const DayCell = ({
  dateStr,
  dayOfMonth,
  tasks,
  isToday,
  isCurrentMonth,
  isWeekend,
  onOpenTask,
  onOpenDay,
}: Props) => {
  const visible = tasks.slice(0, MAX_VISIBLE);
  const hiddenCount = tasks.length - visible.length;
  const donePomodoros = tasks.reduce((total, task) => total + task.pomodoroCount, 0);

  const cellToneClass = getCellToneClass(isToday, isCurrentMonth, isWeekend);
  const dayNumberClass = getDayNumberClass(isToday, isCurrentMonth);

  const handleOpenDay = (): void => onOpenDay(dateStr);

  return (
    <div
      className={cn(
        "border-border flex min-h-0 flex-col gap-1 border-r border-b p-1.5 transition-colors last:border-r-0",
        cellToneClass,
      )}
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handleOpenDay}
          aria-label="この日の予定を見る"
          className={cn(
            "text-xs font-bold tabular-nums transition-opacity hover:opacity-70",
            dayNumberClass,
          )}
        >
          {dayOfMonth}
        </button>
        {donePomodoros > 0 && (
          <span className="bg-primary/10 text-primary flex items-center gap-0.5 rounded-full px-1.5 py-px text-[9px] font-bold tabular-nums">
            <PiTimerBold className="size-2.5" />
            {donePomodoros}
          </span>
        )}
      </div>

      <div className="flex min-h-0 flex-col gap-0.5 overflow-hidden">
        {visible.map((task) => (
          <CellTaskChip
            key={task.id}
            task={task}
            isCurrentMonth={isCurrentMonth}
            onOpenTask={onOpenTask}
          />
        ))}
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={handleOpenDay}
            className="text-muted-foreground hover:text-foreground px-1 text-left text-[10px] font-semibold transition-colors"
          >
            ほか {hiddenCount} 件
          </button>
        )}
      </div>
    </div>
  );
};
