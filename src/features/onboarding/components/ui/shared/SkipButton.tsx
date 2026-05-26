type Props = {
  onClick: () => void;
  disabled?: boolean | undefined;
};

/** ウィザード右上の「スキップ →」ボタン。押すと全体スキップ（onboardedAt セット + /tasks へ）*/
export const SkipButton = ({ onClick, disabled }: Props) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="text-muted-foreground hover:text-foreground text-sm font-medium transition disabled:opacity-50"
  >
    スキップ →
  </button>
);
