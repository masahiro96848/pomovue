"use client";

import Link from "next/link";
import { PiHouseDuotone, PiMagnifyingGlassDuotone } from "react-icons/pi";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <div className="bg-muted flex size-14 items-center justify-center rounded-full">
          <PiMagnifyingGlassDuotone className="text-muted-foreground size-6" />
        </div>
        <div>
          <h1 className="text-foreground text-2xl font-bold tracking-tight">
            ページが見つかりません
          </h1>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            お探しのページは存在しないか、移動された可能性があります。
          </p>
        </div>
        <Link
          href="/tasks"
          className="bg-primary text-primary-foreground hover:bg-primary/90 mt-2 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        >
          <PiHouseDuotone className="size-4" />
          ホームへ戻る
        </Link>
      </div>
    </div>
  );
}
