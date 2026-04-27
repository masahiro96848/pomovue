import { LandingPageTemplate } from "@features/landing-page/components/server";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pomovue - ポモドーロで集中して振り返る",
  description:
    "ポモドーロで集中し、タスクを記録し、週次で振り返る。Pomovue は「計画 → 実行 → 蓄積 → 振り返り」のサイクルであなたの時間感覚を磨くタイムトラッカーです。",
  openGraph: {
    title: "Pomovue - ポモドーロで集中して振り返る",
    description:
      "毎週、少しずつ、時間の使い方がうまくなる。個人向けタイムトラッキング × 振り返りアプリ。",
    type: "website",
  },
};

export default function Page() {
  return <LandingPageTemplate />;
}
