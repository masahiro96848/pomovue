import { PiArrowRightBold, PiSealCheckFill } from "react-icons/pi";
import { Link } from "react-router";

import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

export const FinalCtaSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section--dark">
      <div ref={ref} className="lp-container lp-final-cta lp-reveal">
        <h2 className="lp-final-cta__title">今日から、少しずつ。</h2>
        <p className="lp-final-cta__subtitle">
          Googleアカウントで、すぐに始められます。
          <br className="lp-br" />
          最初の1ポモドーロが、成長の第一歩。
        </p>
        <div className="lp-final-cta__buttons">
          <Link to="/login" className="lp-final-cta__button-secondary">
            ログイン
          </Link>
          <Link to="/signup" className="lp-final-cta__button">
            無料で始める
            <PiArrowRightBold />
          </Link>
        </div>
        <p className="lp-final-cta__note">
          <PiSealCheckFill className="lp-final-cta__note-icon" />
          Googleアカウントで30秒。クレジットカード不要。
        </p>
      </div>
    </section>
  );
};
