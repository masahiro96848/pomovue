import { PiCaretLeftBold, PiCaretRightBold } from "react-icons/pi";

import type { components } from "@external/api-client/generated/types";

type WeeklyReviewNavigation = components["schemas"]["WeeklyReviewNavigation"];

type WeekSelectorProps = {
  label: string;
  navigation: WeeklyReviewNavigation;
  onPrev: () => void;
  onNext: () => void;
};

export const WeekSelector = ({ label, navigation, onPrev, onNext }: WeekSelectorProps) => (
  <div className="border-border bg-card inline-flex items-center gap-1 rounded-full border px-1.5 py-1">
    <button
      type="button"
      onClick={onPrev}
      disabled={!navigation.prevWeekStart}
      className="text-muted-foreground hover:text-foreground hover:bg-muted flex size-8 items-center justify-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-30"
      aria-label="前の週"
    >
      <PiCaretLeftBold className="size-3.5" />
    </button>
    <span className="text-foreground px-2 text-sm font-semibold tabular-nums">{label}</span>
    <button
      type="button"
      onClick={onNext}
      disabled={!navigation.nextWeekStart}
      className="text-muted-foreground hover:text-foreground hover:bg-muted flex size-8 items-center justify-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-30"
      aria-label="次の週"
    >
      <PiCaretRightBold className="size-3.5" />
    </button>
  </div>
);
