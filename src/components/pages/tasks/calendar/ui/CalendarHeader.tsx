import { PiCaretLeftBold, PiCaretRightBold } from "react-icons/pi";

import { formatMonthLabel } from "../shared/month-grid";

type Props = {
  monthAnchor: string;
  onPrev: () => void;
  onNext: () => void;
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
    className="text-muted-foreground hover:text-primary flex size-7 items-center justify-center rounded-full transition-colors"
  >
    {children}
  </button>
);

/** 月ラベル + 前後ナビ（PageHeader の action として配置する） */
export const CalendarHeader = ({ monthAnchor, onPrev, onNext }: Props) => (
  <div className="border-border bg-card flex items-center gap-2 rounded-full border py-1.5 pr-1.5 pl-4">
    <span className="text-sm font-bold tabular-nums">{formatMonthLabel(monthAnchor)}</span>
    <div className="flex items-center gap-0.5">
      <NavButton onClick={onPrev} label="前の月">
        <PiCaretLeftBold className="size-4" />
      </NavButton>
      <NavButton onClick={onNext} label="次の月">
        <PiCaretRightBold className="size-4" />
      </NavButton>
    </div>
  </div>
);
