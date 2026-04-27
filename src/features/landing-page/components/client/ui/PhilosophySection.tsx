"use client";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

export function PhilosophySection() {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--dark">
      <div ref={ref} className="lp-container lp-reveal">
        <div className="lp-philosophy__text">
          <p className="lp-philosophy__quote">
            「忙しい」を「充実している」に変える。
            <br />
            それは、時間を意識することから始まる。
          </p>
          <p className="lp-philosophy__desc">
            Pomovue は単なるタイマーアプリではありません。
            毎週の小さな振り返りを通じて、あなた自身の時間の使い方のクセに気づき、
            少しずつ理想の働き方に近づいていくためのパートナーです。
          </p>
        </div>
      </div>
    </section>
  );
}
