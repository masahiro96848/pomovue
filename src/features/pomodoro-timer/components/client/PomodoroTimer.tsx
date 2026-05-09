"use client";

import { useEffect, useRef, useState } from "react";

import { POMODORO_STATUS } from "../../context/PomodoroContext";
import { usePomodoro } from "../../hooks/usePomodoro";
import { CompactTimer } from "../ui/CompactTimer";
import { ExpandedPanel } from "../ui/ExpandedPanel";

export const PomodoroTimer = () => {
  const { state } = usePomodoro();
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const prevStatusRef = useRef(state.status);

  useEffect(() => {
    const hasJustStartedWorking =
      prevStatusRef.current === POMODORO_STATUS.IDLE && state.status === POMODORO_STATUS.WORKING;
    const isInBreak = state.status === POMODORO_STATUS.BREAK;

    if (hasJustStartedWorking || isInBreak) {
      setIsExpanded(true);
    }
    prevStatusRef.current = state.status;
  }, [state.status]);

  if (state.status === POMODORO_STATUS.IDLE) {
    return null;
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="border-border hover:bg-muted/50 flex min-h-[44px] items-center rounded-xl border px-2.5 py-1.5 transition-colors"
      >
        <CompactTimer />
      </button>

      {isExpanded && <ExpandedPanel onClose={() => setIsExpanded(false)} />}
    </div>
  );
};
