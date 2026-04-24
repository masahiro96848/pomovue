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
      <span className="inline-flex size-6 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-orange-400 shadow-sm shadow-red-500/30">
        <span className="size-1.5 animate-pulse rounded-full bg-white" />
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="text-muted-foreground inline-flex size-6 items-center justify-center rounded-full transition-all hover:bg-gradient-to-br hover:from-red-500 hover:to-orange-400 hover:text-white hover:shadow-sm hover:shadow-red-500/30"
      title="ポモドーロを開始"
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none">
        <polygon points="6 3 20 12 6 21 6 3" />
      </svg>
    </button>
  );
}
