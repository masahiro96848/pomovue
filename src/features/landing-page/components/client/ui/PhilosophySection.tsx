"use client";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

export const PhilosophySection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--dark">
      <div ref={ref} className="lp-container lp-reveal">
        <div className="lp-philosophy__text">
          <p className="lp-philosophy__quote">
            集中して、記録して、振り返る。
            <br className="lp-br" />
            その積み重ねが、時間の使い方を変えていく。
          </p>
          <p className="lp-philosophy__desc">
            ただのタイマーではなく、振り返りで気づきを得るアプリ。
            <br className="lp-br" />
            毎週の小さな改善が、よりよい習慣につながります。
          </p>
        </div>
      </div>
    </section>
  );
};
