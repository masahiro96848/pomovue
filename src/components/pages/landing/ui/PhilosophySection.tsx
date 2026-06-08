import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

export const PhilosophySection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--dark">
      <div ref={ref} className="lp-container lp-reveal">
        <div className="lp-philosophy__text">
          <p className="lp-philosophy__brand">
            Grow<span className="lp-philosophy__brand-vie">vie</span>
          </p>
          <p className="lp-philosophy__quote">
            Grow（成長）と Vie（人生）から生まれた名前。
            <br className="lp-br" />
            集中して、記録して、振り返る。その積み重ねが、毎日を育てていく。
          </p>
          <p className="lp-philosophy__desc">
            ただのタイマーでも、ただのタスク管理でもない。
            <br className="lp-br" />
            小さな振り返りを重ねて、時間の使い方そのものを育てるためのアプリです。
          </p>
        </div>
      </div>
    </section>
  );
};
