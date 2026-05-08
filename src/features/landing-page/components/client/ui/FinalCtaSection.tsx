"use client";

import Link from "next/link";
import { PiArrowRightBold } from "react-icons/pi";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

export const FinalCtaSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section--dark">
      <div ref={ref} className="lp-container lp-final-cta lp-reveal">
        <h2 className="lp-final-cta__title">今日から、時間と向き合おう。</h2>
        <p className="lp-final-cta__subtitle">
          無料で始められます。クレジットカードは不要です。アカウント作成は数秒で完了します。
        </p>
        <div className="lp-final-cta__buttons">
          <Link href="/login" className="lp-final-cta__button-secondary">
            ログイン
          </Link>
          <Link href="/signup" className="lp-final-cta__button">
            無料で始める
            <PiArrowRightBold />
          </Link>
        </div>
      </div>
    </section>
  );
};
