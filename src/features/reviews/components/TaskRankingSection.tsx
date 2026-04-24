import { SectionCard } from "./SectionCard";

import type { TaskPomodoroRanking } from "../types";

type TaskRankingSectionProps = {
  tasks: TaskPomodoroRanking[];
};

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
}

export function TaskRankingSection({ tasks }: TaskRankingSectionProps) {
  return (
    <SectionCard title="タスク別ポモドーロランキング">
      {tasks.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {tasks.map((task, index) => (
            <li key={task.taskId} className="flex items-center gap-3 rounded-lg px-2 py-2">
              <span className="text-muted-foreground w-5 shrink-0 text-right text-sm font-bold tabular-nums">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-foreground truncate text-sm font-medium">
                    {task.taskTitle}
                  </span>
                  {task.goalName && (
                    <span className="text-muted-foreground shrink-0 text-xs">
                      ({task.goalName})
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-xs tabular-nums">
                <span className="font-semibold text-red-600">x{task.pomodoroCount}</span>
                <span className="text-muted-foreground">{formatMinutes(task.totalMinutes)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
