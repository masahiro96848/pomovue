"use client";

import Link from "next/link";
import { PiArrowLeft } from "react-icons/pi";

export const BackLink = () => (
  <Link
    href="/goals"
    className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
  >
    <PiArrowLeft className="size-4" />
    ゴール一覧
  </Link>
);
