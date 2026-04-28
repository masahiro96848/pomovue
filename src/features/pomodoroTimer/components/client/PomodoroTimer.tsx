"use client";

import { useState } from "react";

import { usePomodoro } from "../../hooks/usePomodoro";
import { CompactTimer } from "./CompactTimer";
import { ExpandedPanel } from "./ExpandedPanel";

export function PomodoroTimer() {
  const { state } = usePomodoro();
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  if (state.status === "idle") {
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
}
