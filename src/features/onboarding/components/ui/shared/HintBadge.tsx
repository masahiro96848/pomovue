import { cn } from "@shared/lib/utils";

type Tone = "primary" | "info";

type Props = {
  emoji: string;
  tone?: Tone | undefined;
  children: React.ReactNode;
};

const TONE_CLASS: Record<Tone, string> = {
  primary: "bg-primary/10",
  info: "bg-info/10",
};

/** ヒーロー系 Step で使う、ヒント表示用のバッジ */
export const HintBadge = ({ emoji, tone = "primary", children }: Props) => (
  <div
    className={cn(
      "text-foreground inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium sm:text-base",
      TONE_CLASS[tone],
    )}
  >
    <span>{emoji}</span>
    <span>{children}</span>
  </div>
);
