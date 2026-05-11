import Link from "next/link";
import { PiNotePencilDuotone, PiXBold } from "react-icons/pi";

type Props = {
  isVisible: boolean;
  onDismiss: () => void;
};

export const WeeklyReviewBanner = ({ isVisible, onDismiss }: Props): React.ReactNode => {
  if (!isVisible) return null;

  return (
    <div className="mb-4">
      <div className="bg-primary/12 border-primary/25 flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="bg-primary/15 flex size-8 shrink-0 items-center justify-center rounded-lg">
            <PiNotePencilDuotone className="text-primary size-[18px]" />
          </div>
          <div className="min-w-0">
            <p className="text-foreground text-sm font-medium">今週の振り返りができます</p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              今週の頑張りを振り返って、来週に活かしましょう
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/review"
            onClick={onDismiss}
            className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg px-4 py-2 text-xs font-semibold shadow-sm transition-colors"
          >
            振り返る
          </Link>
          <button
            type="button"
            onClick={onDismiss}
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors"
            aria-label="閉じる"
          >
            <PiXBold className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
