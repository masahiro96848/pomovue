"use client";

import Link from "next/link";
import { PiArrowClockwiseBold, PiHouseDuotone, PiWarningDuotone } from "react-icons/pi";

export default function PrivateError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-20">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <div className="bg-destructive/10 flex size-14 items-center justify-center rounded-full">
          <PiWarningDuotone className="text-destructive size-6" />
        </div>
        <div>
          <h1 className="text-foreground text-xl font-bold tracking-tight">エラーが発生しました</h1>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            予期しないエラーが発生しました。もう一度お試しいただくか、ダッシュボードに戻ってください。
          </p>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <button
            onClick={reset}
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
          >
            <PiArrowClockwiseBold className="size-4" />
            再試行
          </button>
          <Link
            href="/dashboard"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
          >
            <PiHouseDuotone className="size-4" />
            ダッシュボード
          </Link>
        </div>
      </div>
    </div>
  );
}
