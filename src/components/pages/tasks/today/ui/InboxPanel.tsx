import { PiPlusBold, PiTrayBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { CalendarTask } from "../../shared/types";

type Props = {
  tasks: CalendarTask[];
  onTaskClick: (task: CalendarTask) => void;
  onAddTask: () => void;
};

const InboxTaskCard = ({
  task,
  onClick,
}: {
  task: CalendarTask;
  onClick: (task: CalendarTask) => void;
}) => (
  <button
    type="button"
    onClick={() => onClick(task)}
    className="border-border bg-card hover:border-primary/50 hover:bg-muted/40 flex w-full flex-col gap-1 rounded-lg border px-3 py-2 text-left transition-colors"
  >
    <div className="flex items-center gap-1.5">
      {task.priority === "high" && (
        <span className="flex-shrink-0 rounded bg-red-600 px-1 py-px text-[9px] font-extrabold text-white">
          高
        </span>
      )}
      <span className={cn("min-w-0 flex-1 truncate text-sm font-semibold")}>{task.title}</span>
    </div>
    {task.goal && (
      <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
        <span
          className="inline-block size-2 flex-shrink-0 rounded-full"
          style={{ backgroundColor: task.goal.color ?? "var(--color-muted-foreground)" }}
        />
        {task.goal.name}
      </span>
    )}
  </button>
);

export const InboxPanel = ({ tasks, onTaskClick, onAddTask }: Props) => {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <PiTrayBold className="text-muted-foreground size-4" />
          <h2 className="text-sm font-bold">インボックス</h2>
          <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums">
            {tasks.length}
          </span>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-2">
        {tasks.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-xs">
            未スケジュールのタスクはありません
          </p>
        ) : (
          tasks.map((task) => <InboxTaskCard key={task.id} task={task} onClick={onTaskClick} />)
        )}
      </div>

      <div className="border-border border-t p-3">
        <button
          type="button"
          onClick={onAddTask}
          className="text-muted-foreground hover:text-foreground hover:bg-muted flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
        >
          <PiPlusBold className="size-3.5" />
          タスクを追加
        </button>
      </div>
    </div>
  );
};
