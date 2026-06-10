import { useDroppable } from "@dnd-kit/core";
import { PiArchiveBold, PiClockCounterClockwiseBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { PlanTaskCard } from "./PlanTaskCard";

import type { PlanUnscheduleDropData } from "../shared/dnd";
import type { PlanGoal, PlanTask } from "../shared/task";

type Props = {
  leftovers: PlanTask[];
  backlog: PlanTask[];
  goals: PlanGoal[];
};

type BacklogGroup = {
  goal: PlanGoal | null;
  tasks: PlanTask[];
};

// バックログをゴール別にグループ化する（ゴール一覧の順 → 末尾に未紐付け）。
const groupByGoal = (tasks: PlanTask[], goals: PlanGoal[]): BacklogGroup[] => {
  const groups: BacklogGroup[] = goals.map((goal) => ({
    goal,
    tasks: tasks.filter((task) => task.goalId === goal.id),
  }));
  const ungrouped = tasks.filter((task) => task.goalId === null);
  if (ungrouped.length > 0) groups.push({ goal: null, tasks: ungrouped });
  return groups.filter((group) => group.tasks.length > 0);
};

const SectionHeader = ({
  icon,
  iconBg,
  title,
  description,
  count,
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  description: string;
  count: number;
}) => (
  <div className="border-border/60 bg-card/90 sticky top-0 z-10 flex items-center gap-2.5 border-y px-3 py-2.5 backdrop-blur-sm first:border-t-0">
    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", iconBg)}>
      {icon}
    </span>
    <div className="min-w-0 flex-1">
      <h2 className="text-foreground text-sm leading-tight font-bold">{title}</h2>
      <p className="text-muted-foreground truncate text-[10px] leading-tight">{description}</p>
    </div>
    <span className="bg-muted text-muted-foreground shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums">
      {count}
    </span>
  </div>
);

export const SupplyRail = ({ leftovers, backlog, goals }: Props) => {
  const dropData: PlanUnscheduleDropData = { kind: "plan-unschedule" };
  const { setNodeRef, isOver } = useDroppable({ id: "plan-supply", data: dropData });

  const backlogGroups = groupByGoal(backlog, goals);
  const isEmpty = leftovers.length === 0 && backlog.length === 0;

  return (
    <aside
      ref={setNodeRef}
      className={cn(
        "border-border flex h-full w-72 flex-shrink-0 flex-col overflow-y-auto border-r bg-[color-mix(in_srgb,var(--muted)_25%,var(--background))] transition-colors",
        isOver && "bg-primary/5 ring-primary/40 ring-2 ring-inset",
      )}
    >
      {isOver && (
        <div className="bg-primary/10 text-primary mx-3 mt-3 rounded-lg border border-dashed border-current px-3 py-2 text-center text-[11px] font-bold">
          ここにドロップして未計画に戻す
        </div>
      )}
      <SectionHeader
        icon={<PiClockCounterClockwiseBold className="size-4 text-white" />}
        iconBg="bg-amber-500"
        title="先週のやり残し"
        description="予定日を過ぎた未完了タスク"
        count={leftovers.length}
      />
      <div className="flex flex-col gap-1.5 px-3 pt-2.5 pb-3">
        {leftovers.length === 0 ? (
          <p className="text-muted-foreground py-2 text-center text-[11px]">やり残しはありません</p>
        ) : (
          leftovers.map((task) => <PlanTaskCard key={task.id} task={task} idPrefix="leftover" />)
        )}
      </div>

      <SectionHeader
        icon={<PiArchiveBold className="size-4 text-white" />}
        iconBg="bg-orange-500"
        title="ゴールから追加"
        description="日付がまだ決まっていないバックログ"
        count={backlog.length}
      />
      <div className="flex flex-col gap-2 px-3 pt-2.5 pb-4">
        {backlogGroups.length === 0 ? (
          <p className="text-muted-foreground py-2 text-center text-[11px]">
            未計画のタスクはありません
          </p>
        ) : (
          backlogGroups.map((group) => (
            <div key={group.goal?.id ?? "ungrouped"} className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5 px-0.5">
                <span
                  className="inline-block size-1.5 flex-shrink-0 rounded-full"
                  style={{
                    backgroundColor: group.goal?.color ?? "var(--color-muted-foreground)",
                  }}
                />
                <span className="text-muted-foreground truncate text-[10px] font-semibold">
                  {group.goal?.name ?? "ゴールなし"}
                </span>
              </div>
              {group.tasks.map((task) => (
                <PlanTaskCard key={task.id} task={task} idPrefix="backlog" />
              ))}
            </div>
          ))
        )}
      </div>

      {isEmpty && (
        <p className="text-muted-foreground mt-auto px-3 pb-4 text-center text-[11px] leading-relaxed">
          ゴール画面でタスクを作るか、Today で雑務を追加すると、ここに供給されます。
        </p>
      )}
    </aside>
  );
};
