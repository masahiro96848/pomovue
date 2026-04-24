"use client";

import { usePomodoro } from "../hooks/usePomodoro";

type Props = {
  task: {
    id: string;
    title: string;
    goalId: string | null;
    goalColor: string | null;
  };
};

export function PomodoroStartButton({ task }: Props) {
  const { state, startPomodoro } = usePomodoro();
  const isActiveForThis = state.status === "working" && state.taskId === task.id;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isActiveForThis) return;
    startPomodoro(task);
  };

  if (isActiveForThis) {
    return (
      <span className="bg-primary/20 text-primary inline-flex size-5 items-center justify-center rounded-full">
        <span className="bg-primary size-1.5 animate-pulse rounded-full" />
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="text-muted-foreground hover:text-primary hover:bg-primary/10 inline-flex size-5 items-center justify-center rounded-full transition-colors"
      title="ポモドーロを開始"
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none">
        <polygon points="6 3 20 12 6 21 6 3" />
      </svg>
    </button>
  );
}
