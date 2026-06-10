import { PiCaretLeftBold, PiCheckCircleBold, PiCircleBold, PiTimerBold } from "react-icons/pi";

import { Drawer } from "@shared/components/ui/Drawer";
import { DAY_LABELS_JA, formatMinutes } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import type { CSSProperties } from "react";
import type { CalendarTask } from "../../shared/types";

// 日リスト（その日の全タスク）⇄ タスク詳細 の2モードを持つ閲覧専用ドロワー
export type CalendarDrawerState =
  | { kind: "day"; dateStr: string }
  | { kind: "task"; task: CalendarTask; fromDateStr: string | null }
  | null;

type Props = {
  state: CalendarDrawerState;
  tasksByDate: Record<string, CalendarTask[]>;
  onOpenTask: (task: CalendarTask, fromDateStr: string | null) => void;
  onBackToDay: (dateStr: string) => void;
  onClose: () => void;
};

const chipStyleFor = (goalColor: string | null): CSSProperties =>
  goalColor
    ? {
        backgroundColor: `color-mix(in srgb, ${goalColor} 14%, var(--color-card))`,
        borderColor: `color-mix(in srgb, ${goalColor} 36%, transparent)`,
      }
    : {};

const formatDayTitle = (dateStr: string): string => {
  const dayOfWeek = new Date(`${dateStr}T00:00:00`).getDay();
  return `${Number(dateStr.slice(5, 7))}/${Number(dateStr.slice(8, 10))}（${DAY_LABELS_JA[dayOfWeek] ?? ""}）の予定`;
};

const formatTime = (iso: string): string => {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

const buildScheduleLabel = (task: CalendarTask): string => {
  if (!task.scheduledStartTime) return "時刻未定（終日）";
  const start = formatTime(task.scheduledStartTime);
  if (!task.scheduledEndTime) return start;
  return `${start} – ${formatTime(task.scheduledEndTime)}`;
};

// 一覧行のポモ表示（実績/見積）。見積なしで実績もなければ非表示
const buildPomoLabel = (task: CalendarTask): string | null => {
  if (task.estimatedPomodoros !== null) return `${task.pomodoroCount}/${task.estimatedPomodoros}`;
  if (task.pomodoroCount > 0) return String(task.pomodoroCount);
  return null;
};

const DayTaskRow = ({
  task,
  onSelect,
}: {
  task: CalendarTask;
  onSelect: (task: CalendarTask) => void;
}) => {
  const isDone = task.status === "done";
  const pomoLabel = buildPomoLabel(task);
  const hasMetaRow = task.goal !== null || pomoLabel !== null;
  const handleClick = (): void => onSelect(task);

  return (
    <button
      type="button"
      onClick={handleClick}
      style={chipStyleFor(task.goal?.color ?? null)}
      className={cn(
        "border-border bg-card flex w-full flex-col gap-1 rounded-xl border px-3 py-2 text-left transition-all active:scale-[0.99]",
        isDone && "opacity-60",
      )}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={cn(
            "text-foreground min-w-0 flex-1 text-sm font-bold",
            isDone && "text-muted-foreground line-through",
          )}
        >
          {task.title}
        </span>
        <span className="text-muted-foreground shrink-0 text-[11px] font-semibold tabular-nums">
          {buildScheduleLabel(task)}
        </span>
      </div>
      {hasMetaRow && (
        <div className="flex items-center gap-1.5">
          {task.goal && (
            <span className="text-foreground/60 flex min-w-0 items-center gap-1 text-[11px] font-semibold">
              <span
                className="inline-block size-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: task.goal.color ?? "var(--color-muted-foreground)" }}
              />
              <span className="truncate">{task.goal.name}</span>
            </span>
          )}
          {pomoLabel && (
            <span
              className="text-foreground/70 ml-auto flex shrink-0 items-center gap-0.5 text-[11px] font-bold tabular-nums"
              title="実績ポモ / 見積ポモ"
            >
              <PiTimerBold className="text-primary size-3" />
              {pomoLabel}
            </span>
          )}
        </div>
      )}
    </button>
  );
};

const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="border-border/60 flex items-baseline justify-between gap-3 border-b py-2.5 last:border-b-0">
    <span className="text-muted-foreground shrink-0 text-xs font-semibold">{label}</span>
    <span className="text-foreground min-w-0 text-right text-sm font-bold">{value}</span>
  </div>
);

const TaskDetail = ({
  task,
  fromDateStr,
  onBackToDay,
}: {
  task: CalendarTask;
  fromDateStr: string | null;
  onBackToDay: (dateStr: string) => void;
}) => {
  const isDone = task.status === "done";

  const handleBack = (): void => {
    if (fromDateStr) onBackToDay(fromDateStr);
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      {fromDateStr && (
        <button
          type="button"
          onClick={handleBack}
          className="text-muted-foreground hover:text-foreground flex items-center gap-1 self-start text-xs font-semibold transition-colors"
        >
          <PiCaretLeftBold className="size-3" />
          {formatDayTitle(fromDateStr)}に戻る
        </button>
      )}

      <div className="flex items-start gap-2">
        {isDone ? (
          <PiCheckCircleBold className="mt-0.5 size-5 shrink-0 text-emerald-500" />
        ) : (
          <PiCircleBold className="text-muted-foreground/50 mt-0.5 size-5 shrink-0" />
        )}
        <h3 className={cn("text-foreground text-base font-bold", isDone && "line-through")}>
          {task.title}
        </h3>
      </div>

      {task.description && (
        <p className="text-muted-foreground text-sm whitespace-pre-wrap">{task.description}</p>
      )}

      <div className="border-border bg-card rounded-xl border px-4 py-1">
        <DetailRow
          label="ゴール"
          value={
            task.goal ? (
              <span className="flex items-center justify-end gap-1.5">
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: task.goal.color ?? "var(--color-muted-foreground)" }}
                />
                {task.goal.name}
              </span>
            ) : (
              <span className="text-muted-foreground font-semibold">なし</span>
            )
          }
        />
        <DetailRow label="状態" value={isDone ? "完了" : "未完了"} />
        <DetailRow label="時間" value={buildScheduleLabel(task)} />
        <DetailRow
          label="見積"
          value={
            task.estimatedPomodoros !== null ? (
              <span className="flex items-center justify-end gap-1 tabular-nums">
                <PiTimerBold className="size-3.5" />
                {task.estimatedPomodoros}
              </span>
            ) : (
              <span className="text-muted-foreground font-semibold">未設定</span>
            )
          }
        />
        <DetailRow
          label="実績"
          value={
            <span className="flex items-center justify-end gap-1 tabular-nums">
              <PiTimerBold className="text-primary size-3.5" />
              {task.pomodoroCount} 回 ・ {formatMinutes(task.totalMinutes)}
            </span>
          }
        />
      </div>
    </div>
  );
};

export const CalendarDetailDrawer = ({
  state,
  tasksByDate,
  onOpenTask,
  onBackToDay,
  onClose,
}: Props) => {
  const isOpen = state !== null;
  const title = state?.kind === "day" ? formatDayTitle(state.dateStr) : "タスクの詳細";
  const dayTasks = state?.kind === "day" ? (tasksByDate[state.dateStr] ?? []) : [];

  const handleSelectTask = (task: CalendarTask): void => {
    if (state?.kind !== "day") return;
    onOpenTask(task, state.dateStr);
  };

  return (
    <Drawer open={isOpen} onClose={onClose} title={title}>
      {state?.kind === "day" && (
        <div className="flex flex-col gap-2 p-4">
          {dayTasks.map((task) => (
            <DayTaskRow key={task.id} task={task} onSelect={handleSelectTask} />
          ))}
          {dayTasks.length === 0 && (
            <p className="text-muted-foreground py-6 text-center text-sm">予定はありません</p>
          )}
        </div>
      )}
      {state?.kind === "task" && (
        <TaskDetail task={state.task} fromDateStr={state.fromDateStr} onBackToDay={onBackToDay} />
      )}
    </Drawer>
  );
};
