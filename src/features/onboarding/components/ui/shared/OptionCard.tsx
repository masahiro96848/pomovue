import { cn } from "@shared/lib/utils";

type Props = {
  selected: boolean;
  emoji: string;
  onClick: () => void;
  children: React.ReactNode;
};

/** Step 2 / 3 / 4 で使う、選択可能な大型カードボタン（emoji + ラベル）*/
export const OptionCard = ({ selected, emoji, onClick, children }: Props) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-base font-medium transition active:scale-[0.98] sm:gap-4 sm:px-5 sm:py-4",
      selected
        ? "border-primary bg-primary/10 text-foreground"
        : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted/40",
    )}
  >
    <span className="text-2xl">{emoji}</span>
    <span className="flex-1 text-left">{children}</span>
  </button>
);
