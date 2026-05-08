import Link from "next/link";
import { PiNotePencilDuotone, PiRocketLaunchDuotone, PiXBold } from "react-icons/pi";

import type { BannerState } from "@features/tasks/hooks/query/useGetReviewReadiness";

type Props = {
  bannerState: BannerState;
  remainingPomodoros: number;
  remainingActiveDays: number;
  reviewId: string;
  onDismiss: () => void;
};

const buildProgressMessage = (remainingPomodoros: number, remainingActiveDays: number): string => {
  const conditions: string[] = [];
  if (remainingPomodoros > 0) conditions.push(`あと${remainingPomodoros}ポモドーロ`);
  if (remainingActiveDays > 0) conditions.push(`あと${remainingActiveDays}日のアクティブ日`);

  if (conditions.length === 0) return "日曜日になると今週の振り返りができます";
  return `${conditions.join("と")}で今週の振り返りができます`;
};

const ProgressBanner = ({
  remainingPomodoros,
  remainingActiveDays,
}: Pick<Props, "remainingPomodoros" | "remainingActiveDays">): React.ReactNode => (
  <div className="bg-warning/10 border-warning/25 flex items-center gap-3 rounded-xl border px-4 py-3.5">
    <div className="bg-warning/15 flex size-8 shrink-0 items-center justify-center rounded-lg">
      <PiRocketLaunchDuotone className="text-warning size-[18px]" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-foreground text-sm font-medium">振り返りまであと少し</p>
      <p className="text-muted-foreground mt-0.5 text-xs">
        {buildProgressMessage(remainingPomodoros, remainingActiveDays)}
      </p>
    </div>
  </div>
);

const ReadyBanner = ({
  reviewId,
  onDismiss,
}: Pick<Props, "reviewId" | "onDismiss">): React.ReactNode => (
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
        href={`/review/${reviewId}`}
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
);

export const WeeklyReviewBanner = ({
  bannerState,
  remainingPomodoros,
  remainingActiveDays,
  reviewId,
  onDismiss,
}: Props): React.ReactNode => {
  if (bannerState === "hidden") return null;

  if (bannerState === "progress") {
    return (
      <div className="mb-4">
        <ProgressBanner
          remainingPomodoros={remainingPomodoros}
          remainingActiveDays={remainingActiveDays}
        />
      </div>
    );
  }

  return (
    <div className="mb-4">
      <ReadyBanner reviewId={reviewId} onDismiss={onDismiss} />
    </div>
  );
};
