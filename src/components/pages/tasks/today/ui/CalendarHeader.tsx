import { PiCaretLeftBold, PiCaretRightBold } from "react-icons/pi";

import { SegmentControl } from "@shared/components/ui/SegmentControl";

import { CALENDAR_VIEW_MODE } from "../../shared/constants/time-grid";

import { StreakBadge } from "./StreakBadge";

import type { CalendarViewMode } from "../../shared/constants/time-grid";

type Props = {
  viewMode: CalendarViewMode;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  rangeLabel: string;
  currentStreak: number;
  onPrev: () => void;
  onNext: () => void;
  onJumpToToday: () => void;
};

const VIEW_MODE_OPTIONS: { value: CalendarViewMode; label: string }[] = [
  { value: CALENDAR_VIEW_MODE.TODAY, label: "Today" },
  { value: CALENDAR_VIEW_MODE.FEW_DAYS, label: "3 日" },
];

export const CalendarHeader = ({
  viewMode,
  onChangeViewMode,
  rangeLabel,
  currentStreak,
  onPrev,
  onNext,
  onJumpToToday,
}: Props) => {
  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onPrev}
          className="hover:bg-muted flex size-8 items-center justify-center rounded-lg transition-colors"
          aria-label="前へ"
        >
          <PiCaretLeftBold className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={onJumpToToday}
          className="hover:bg-muted rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors sm:px-3"
        >
          今日
        </button>
        <button
          type="button"
          onClick={onNext}
          className="hover:bg-muted flex size-8 items-center justify-center rounded-lg transition-colors"
          aria-label="次へ"
        >
          <PiCaretRightBold className="size-3.5" />
        </button>
      </div>

      <span className="text-foreground hidden text-sm font-bold sm:inline">{rangeLabel}</span>

      <StreakBadge currentStreak={currentStreak} />

      <div className="w-[130px] sm:w-[160px]">
        <SegmentControl value={viewMode} onChange={onChangeViewMode} options={VIEW_MODE_OPTIONS} />
      </div>
    </div>
  );
};
