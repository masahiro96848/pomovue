import { PiCaretLeftBold, PiCaretRightBold } from "react-icons/pi";

import { formatMonthLabel } from "../shared/month-grid";

type Props = {
  monthAnchor: string;
  onPrev: () => void;
  onNext: () => void;
  onJumpToToday: () => void;
};

const NavButton = ({
  onClick,
  children,
  label,
}: {
  onClick: () => void;
  children: React.ReactNode;
  label: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-8 items-center justify-center rounded-md transition-colors"
  >
    {children}
  </button>
);

export const CalendarHeader = ({ monthAnchor, onPrev, onNext, onJumpToToday }: Props) => (
  <div className="flex items-center gap-3">
    <h1 className="text-lg font-bold tabular-nums">{formatMonthLabel(monthAnchor)}</h1>
    <div className="flex items-center gap-1">
      <NavButton onClick={onPrev} label="前の月">
        <PiCaretLeftBold className="size-4" />
      </NavButton>
      <NavButton onClick={onNext} label="次の月">
        <PiCaretRightBold className="size-4" />
      </NavButton>
    </div>
    <button
      type="button"
      onClick={onJumpToToday}
      className="border-border text-muted-foreground hover:bg-muted ml-1 rounded-md border px-3 py-1 text-xs font-semibold transition-colors"
    >
      今日
    </button>
  </div>
);
