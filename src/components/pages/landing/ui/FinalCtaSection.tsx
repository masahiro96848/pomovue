import { PiArrowRightBold } from "react-icons/pi";
import { Link } from "react-router";

import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

export const FinalCtaSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section--dark">
      <div ref={ref} className="lp-container lp-final-cta lp-reveal">
        <h2 className="lp-final-cta__title">まずは1回、25分だけ。</h2>
        <p className="lp-final-cta__subtitle">
          Googleアカウントですぐに始められます。
          <br className="lp-br" />
          続けるかどうかは、1週間ためしてから決めてください。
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
      </div>
    </section>
  );
};
