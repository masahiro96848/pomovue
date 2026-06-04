type Props = {
  emoji: string;
  onClick: () => void;
  children: React.ReactNode;
};

// タップで即選択する大型カードボタン（emoji + ラベル）。
export const OptionCard = ({ emoji, onClick, children }: Props) => (
  <button
    type="button"
    onClick={onClick}
    className="border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted/40 flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-base font-medium transition active:scale-[0.98] sm:gap-4 sm:px-5 sm:py-4"
  >
    <span className="text-2xl">{emoji}</span>
    <span className="flex-1 text-left">{children}</span>
  </button>
);
