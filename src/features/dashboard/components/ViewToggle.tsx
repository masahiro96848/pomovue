"use client";

import type { DashboardViewMode } from "../types";

type Props = {
  viewMode: DashboardViewMode;
  onChange: (mode: DashboardViewMode) => void;
};

export function ViewToggle({ viewMode, onChange }: Props) {
  return (
    <div className="bg-muted inline-flex rounded-lg p-1">
      <button
        type="button"
        onClick={() => onChange("board")}
        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
          viewMode === "board"
            ? "bg-card text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="1" y="1" width="5" height="5" rx="1" />
          <rect x="10" y="1" width="5" height="5" rx="1" />
          <rect x="1" y="10" width="5" height="5" rx="1" />
          <rect x="10" y="10" width="5" height="5" rx="1" />
        </svg>
        ボード
      </button>
      <button
        type="button"
        onClick={() => onChange("calendar")}
        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
          viewMode === "calendar"
            ? "bg-card text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="1" y="2.5" width="14" height="12" rx="1.5" />
          <path d="M1 6.5h14" />
          <path d="M4.5 1v3" />
          <path d="M11.5 1v3" />
        </svg>
        カレンダー
      </button>
    </div>
  );
}
