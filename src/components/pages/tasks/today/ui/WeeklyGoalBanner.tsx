import { PiCaretDownBold, PiCaretUpBold, PiTargetBold } from "react-icons/pi";

import type { components } from "@external/api-client/generated/types";

type WeeklyGoal = components["schemas"]["InsightsWeeklyGoal"];
type WeeklyGoalBreakdown = components["schemas"]["InsightsWeeklyGoalBreakdown"];

type Props = {
  weeklyGoal: WeeklyGoal;
  isOpen: boolean;
  onToggle: () => void;
};

const ProgressBar = ({ done, target }: { done: number; target: number }) => {
  const ratio = target > 0 ? Math.min(done / target, 1) : 0;
  return (
    <span className="bg-muted h-1.5 w-20 overflow-hidden rounded-full">
      <span
        className="bg-primary block h-full rounded-full transition-[width]"
        style={{ width: `${ratio * 100}%` }}
      />
    </span>
  );
};

const GoalRow = ({ goal }: { goal: WeeklyGoalBreakdown }) => (
  <div className="flex items-center gap-2 py-1.5">
    <span
      className="inline-block size-2.5 flex-shrink-0 rounded-full"
      style={{ backgroundColor: goal.goalColor ?? "var(--color-muted-foreground)" }}
    />
    <span className="truncate text-sm font-semibold">{goal.goalName}</span>
    <span className="text-muted-foreground ml-auto text-xs font-bold tabular-nums">
      {goal.donePomodoros} pomo
    </span>
  </div>
);

export const WeeklyGoalBanner = ({ weeklyGoal, isOpen, onToggle }: Props) => {
  const { weeklyPomodoroGoal, completedPomodoros, byGoal } = weeklyGoal;
  const hasTarget = weeklyPomodoroGoal !== null;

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
          {hasTarget
            ? `${completedPomodoros}/${weeklyPomodoroGoal} pomo`
            : `${completedPomodoros} pomo`}
        </span>
        {hasTarget ? (
          <ProgressBar done={completedPomodoros} target={weeklyPomodoroGoal} />
        ) : (
          <span className="text-muted-foreground text-xs">目標未設定</span>
        )}
        {isOpen ? (
          <PiCaretUpBold className="text-muted-foreground ml-auto size-3.5" />
        ) : (
          <PiCaretDownBold className="text-muted-foreground ml-auto size-3.5" />
        )}
      </button>

      {isOpen && (
        <div className="border-border/60 flex flex-col divide-y divide-dashed border-t px-3 pb-2 sm:px-6">
          <p className="text-muted-foreground pt-2 pb-1 text-xs font-semibold">ゴール別内訳</p>
          {byGoal.length === 0 ? (
            <p className="text-muted-foreground py-2 text-xs">今週の記録はまだありません。</p>
          ) : (
            byGoal.map((goal) => <GoalRow key={goal.goalId ?? "uncategorized"} goal={goal} />)
          )}
        </div>
      )}
    </div>
  );
};
