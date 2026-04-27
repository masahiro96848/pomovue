import { SectionCard } from "./SectionCard";

import type { TaskPomodoroRanking } from "../../types/review";

type TaskRankingSectionProps = {
  tasks: TaskPomodoroRanking[];
};

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
}

function EstimateBadge({ estimated, actual }: { estimated: number; actual: number }) {
  const diff = actual - estimated;
  if (diff === 0) {
    return (
      <span className="rounded-full bg-green-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-green-600">
        ±0 ぴったり
      </span>
    );
  }
  if (diff > 0) {
    return (
      <span className="bg-destructive/10 text-destructive rounded-full px-1.5 py-0.5 text-[10px] font-semibold">
        +{diff} 超過
      </span>
    );
  }
  return (
    <span className="bg-primary/10 text-primary rounded-full px-1.5 py-0.5 text-[10px] font-semibold">
      {diff} 余裕
    </span>
  );
}

function EstimationAccuracySummary({ tasks }: { tasks: TaskPomodoroRanking[] }) {
  const withEstimate = tasks.filter(
    (t) => t.estimatedPomodoros != null && t.estimatedPomodoros > 0,
  );
  if (withEstimate.length === 0) return null;

  let overCount = 0;
  let underCount = 0;
  let exactCount = 0;
  let totalDeviation = 0;

  for (const t of withEstimate) {
    const diff = t.pomodoroCount - t.estimatedPomodoros!;
    totalDeviation += Math.abs(diff);
    if (diff > 0) overCount++;
    else if (diff < 0) underCount++;
    else exactCount++;
  }

  const avgDeviation = Math.round((totalDeviation / withEstimate.length) * 10) / 10;

  return (
    <div className="bg-muted/50 mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg px-3 py-2 text-xs">
      <span className="text-muted-foreground font-medium">
        見積もり精度（{withEstimate.length}件）
      </span>
      <span className="text-muted-foreground">
        平均乖離: <span className="text-foreground font-semibold">{avgDeviation}</span>
      </span>
      {exactCount > 0 && <span className="font-semibold text-green-600">{exactCount}件 的中</span>}
      {overCount > 0 && (
        <span className="text-destructive font-semibold">{overCount}件 過小見積もり</span>
      )}
      {underCount > 0 && (
        <span className="text-primary font-semibold">{underCount}件 過大見積もり</span>
      )}
    </div>
  );
}

export function TaskRankingSection({ tasks }: TaskRankingSectionProps) {
  const maxCount = Math.max(...tasks.map((t) => t.pomodoroCount), 1);

  return (
    <SectionCard title="タスク別ポモドーロランキング">
      {tasks.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center text-sm">データがありません</p>
      ) : (
        <>
          <EstimationAccuracySummary tasks={tasks} />
          <ul className="flex flex-col gap-2">
            {tasks.map((task, index) => {
              const hasEstimate = task.estimatedPomodoros != null && task.estimatedPomodoros > 0;
              const isLargeDeviation =
                hasEstimate && Math.abs(task.pomodoroCount - task.estimatedPomodoros!) >= 3;
              const barWidth = (task.pomodoroCount / maxCount) * 100;

              return (
                <li
                  key={task.taskId}
                  className={`flex flex-col gap-1.5 rounded-lg px-2 py-2 ${
                    isLargeDeviation ? "bg-destructive/5 ring-destructive/20 ring-1" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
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
                      {hasEstimate && (
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                          <span className="text-muted-foreground">
                            見積: {task.estimatedPomodoros} → 実績: {task.pomodoroCount}
                          </span>
                          <EstimateBadge
                            estimated={task.estimatedPomodoros!}
                            actual={task.pomodoroCount}
                          />
                        </div>
                      )}
                    </div>
                    <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                      {formatMinutes(task.totalMinutes)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pl-8">
                    <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                      <div
                        className="bg-primary h-full rounded-full transition-all"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <span className="text-foreground w-10 shrink-0 text-right text-xs font-semibold tabular-nums">
                      {task.pomodoroCount}回
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </SectionCard>
  );
}
