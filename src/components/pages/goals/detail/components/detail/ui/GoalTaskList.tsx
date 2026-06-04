import { PiCalendarBlankDuotone } from "react-icons/pi";

import { PriorityBadge } from "@shared/components/ui/PriorityBadge";
import { formatDate } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import type { components } from "@external/api-client/generated/types";

type Task = components["schemas"]["Task"];

type Props = {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
};

export const GoalTaskList = ({ tasks, onSelectTask }: Props) => (
  <div className="flex flex-col gap-2">
    {tasks.map((task) => {
      const isDone = task.status === "done";
      return (
        <button
          key={task.id}
          type="button"
          onClick={() => onSelectTask(task)}
          className={cn(
            "border-border bg-card hover:bg-muted/40 focus-visible:ring-ring/50 w-full overflow-hidden rounded-xl border text-left shadow-sm transition-colors outline-none focus-visible:ring-2",
            isDone && "opacity-60",
          )}
        >
          <div className="flex items-start gap-3 px-3 py-3 sm:px-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span
                className={cn(
                  "text-sm leading-snug font-semibold",
                  isDone && "text-muted-foreground line-through",
                )}
              >
                {task.title}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {task.priority === "high" && <PriorityBadge variant="icon" />}
                {task.scheduledDate && (
                  <span className="text-muted-foreground inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums">
                    <PiCalendarBlankDuotone className="size-4" />
                    {formatDate(task.scheduledDate)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </button>
      );
    })}
  </div>
);
