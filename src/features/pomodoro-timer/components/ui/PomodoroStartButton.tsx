"use client";

import { POMODORO_STATUS } from "../../context/PomodoroContext";
import { usePomodoro } from "../../hooks/usePomodoro";

type Props = {
  task: {
    id: string;
    title: string;
    goalId: string | null;
    goalColor: string | null;
  };
};

export const PomodoroStartButton = ({ task }: Props) => {
  const { state, startPomodoro } = usePomodoro();
  const isActiveForThis = state.status === POMODORO_STATUS.WORKING && state.taskId === task.id;
  const isOtherActive = state.status !== POMODORO_STATUS.IDLE && !isActiveForThis;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isActiveForThis || isOtherActive) return;
    startPomodoro(task);
  };

  if (isActiveForThis) {
    return (
      <span className="from-primary to-primary/80 shadow-primary/30 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-gradient-to-br shadow-sm">
        <span className="size-1.5 animate-pulse rounded-full bg-white" />
      </span>
    );
  }

  if (isOtherActive) {
    return (
      <span className="text-muted-foreground/30 inline-flex min-h-[44px] min-w-[44px] cursor-not-allowed items-center justify-center rounded-full">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none">
          <polygon points="6 3 20 12 6 21 6 3" />
        </svg>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="text-muted-foreground hover:from-primary hover:to-primary/80 hover:shadow-primary/30 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition-all hover:bg-gradient-to-br hover:text-white hover:shadow-sm"
      title="ポモドーロを開始"
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none">
        <polygon points="6 3 20 12 6 21 6 3" />
      </svg>
    </button>
  );
};
