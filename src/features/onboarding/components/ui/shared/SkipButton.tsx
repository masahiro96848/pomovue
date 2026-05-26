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
    className="text-xs text-stone-400 hover:text-stone-200 disabled:opacity-50"
  >
    スキップ →
  </button>
);
