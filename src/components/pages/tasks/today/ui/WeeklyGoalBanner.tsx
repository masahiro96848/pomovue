import { PiCaretDownBold, PiCaretUpBold, PiCheckBold, PiTargetBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import type { WeeklyGoalProgress } from "../../shared/types";

type Props = {
  goals: WeeklyGoalProgress[];
  achievedCount: number;
  isOpen: boolean;
  onToggle: () => void;
};

const MAX_DOTS = 10;

const ProgressDots = ({ goal }: { goal: WeeklyGoalProgress }) => {
  if (goal.targetPomodoros === null || goal.targetPomodoros > MAX_DOTS) return null;
  const filled = Math.min(goal.donePomodoros, goal.targetPomodoros);
  return (
    <span className="flex items-center gap-1">
      {Array.from({ length: goal.targetPomodoros }, (_, i) => (
        <span
          key={i}
          className={cn("size-2 rounded-full", i < filled ? "" : "bg-muted")}
          style={i < filled ? { backgroundColor: goal.color ?? "var(--color-primary)" } : undefined}
        />
      ))}
    </span>
  );
};

const GoalRow = ({ goal }: { goal: WeeklyGoalProgress }) => {
  const isManual = goal.targetPomodoros === null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
      <span className="flex min-w-0 items-center gap-2">
        <span
          className="inline-block size-2.5 flex-shrink-0 rounded-full"
          style={{ backgroundColor: goal.color ?? "var(--color-muted-foreground)" }}
        />
        <span className="truncate text-sm font-semibold">{goal.name}</span>
      </span>

      <span className="text-muted-foreground text-xs">
        {isManual ? "数値目標なし" : `目標: 週${goal.targetPomodoros} pomo`}
      </span>

      <span className="ml-auto flex items-center gap-2">
        <ProgressDots goal={goal} />
        {isManual ? (
          <span
            className={cn(
              "inline-flex size-4 items-center justify-center rounded border",
              goal.isAchieved
                ? "border-emerald-500 bg-emerald-500 text-white"
                : "border-border text-transparent",
            )}
          >
            <PiCheckBold className="size-2.5" />
          </span>
        ) : (
          <span
            className={cn(
              "text-xs font-bold tabular-nums",
              goal.isAchieved ? "text-emerald-600" : "text-foreground",
            )}
          >
            {goal.donePomodoros}/{goal.targetPomodoros}
          </span>
        )}
      </span>
    </div>
  );
};

export const WeeklyGoalBanner = ({ goals, achievedCount, isOpen, onToggle }: Props) => {
  return (
    <div className="border-border bg-muted/30 border-b">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="hover:bg-muted/50 flex w-full items-center gap-2 px-3 py-2 text-left transition-colors sm:px-6"
      >
        <PiTargetBold className="text-primary size-4 flex-shrink-0" />
        <span className="text-sm font-bold">週間目標</span>
        <span className="text-muted-foreground text-xs font-semibold tabular-nums">
          {achievedCount}/{goals.length} 達成
        </span>
        {isOpen ? (
          <PiCaretUpBold className="text-muted-foreground ml-auto size-3.5" />
        ) : (
          <PiCaretDownBold className="text-muted-foreground ml-auto size-3.5" />
        )}
      </button>

      {isOpen && (
        <div className="border-border/60 flex flex-col divide-y divide-dashed border-t px-3 pb-2 sm:px-6">
          {goals.map((goal) => (
            <GoalRow key={goal.id} goal={goal} />
          ))}
        </div>
      )}
    </div>
  );
};
