"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { PiArrowClockwiseBold, PiWarningDuotone } from "react-icons/pi";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <div className="bg-destructive/10 flex size-14 items-center justify-center rounded-full">
          <PiWarningDuotone className="text-destructive size-6" />
        </div>
        <div>
          <h1 className="text-foreground text-2xl font-bold tracking-tight">
            エラーが発生しました
          </h1>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            予期しないエラーが発生しました。もう一度お試しください。
          </p>
        </div>
        <button
          onClick={reset}
          className="bg-primary text-primary-foreground hover:bg-primary/90 mt-2 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        >
          <PiArrowClockwiseBold className="size-4" />
          再試行
        </button>
      </div>
    </div>
  );
}
