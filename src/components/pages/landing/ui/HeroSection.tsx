import {
  PiArrowRightBold,
  PiCalendarDotsDuotone,
  PiChartBarDuotone,
  PiFireDuotone,
  PiGearDuotone,
  PiNotePencilDuotone,
  PiRepeatBold,
  PiSealCheckDuotone,
  PiTargetDuotone,
  PiTimerDuotone,
} from "react-icons/pi";
import { Link } from "react-router";

import { BrandLogo } from "@shared/components/shared/BrandLogo";

import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

import { ReviewGrowthMock } from "./ReviewGrowthMock";

const DashboardPreview = () => (
  <div className="lp-hero__preview">
    <div className="lp-preview__header">
      <span className="lp-preview__dot" style={{ backgroundColor: "#ef4444" }} />
      <span className="lp-preview__dot" style={{ backgroundColor: "#eab308" }} />
      <span className="lp-preview__dot" style={{ backgroundColor: "#22c55e" }} />
      <span className="lp-preview__title-bar">Growvie - 振り返り</span>
    </div>

    <div className="lp-preview__layout">
      <div className="lp-preview__sidebar">
        <div className="lp-preview__sidebar-brand">G</div>
        <nav className="lp-preview__sidebar-nav">
          <span className="lp-preview__sidebar-icon">
            <PiCalendarDotsDuotone />
          </span>
          <span className="lp-preview__sidebar-icon">
            <PiTargetDuotone />
          </span>
          <span className="lp-preview__sidebar-icon">
            <PiNotePencilDuotone />
          </span>
          <span className="lp-preview__sidebar-icon lp-preview__sidebar-icon--active">
            <PiChartBarDuotone />
          </span>
          <span className="lp-preview__sidebar-icon">
            <PiGearDuotone />
          </span>
        </nav>
      </div>

      <div className="lp-preview__main">
        <ReviewGrowthMock />
      </div>
    </div>
  </div>
);

export const HeroSection = () => {
  const ref = useRevealOnScroll(0.05);

  return (
    <section className="lp-hero">
      <div ref={ref} className="lp-container lp-hero__grid lp-reveal">
        <div className="lp-hero__copy">
          <div className="lp-hero__brand">
            <BrandLogo size="lg" />
          </div>
          <h1 className="lp-hero__title">
            時間の使い方は、
            <br className="lp-br" />
            <span className="lp-hero__title-accent">振り返るほど育つ。</span>
          </h1>
          <p className="lp-hero__subtitle">
            ポモドーロで集中した時間は、自動で記録。
            <br className="lp-br" />
            週末に5分だけ振り返ると、時間の使い方が少しずつ変わっていきます。
          </p>
          <div className="lp-hero__actions">
            <Link to="/signup" className="lp-hero__cta">
              無料で始める
              <PiArrowRightBold />
            </Link>
            <Link to="/login" className="lp-hero__cta-secondary">
              ログイン
            </Link>
          </div>
          <ul className="lp-hero__features">
            <li className="lp-hero__feature">
              <span className="lp-hero__feature-icon">
                <PiTimerDuotone />
              </span>
              自動で記録
            </li>
            <li className="lp-hero__feature">
              <span className="lp-hero__feature-icon">
                <PiFireDuotone />
              </span>
              連続記録で続く
            </li>
            <li className="lp-hero__feature">
              <span className="lp-hero__feature-icon">
                <PiSealCheckDuotone />
              </span>
              週末5分の振り返り
            </li>
          </ul>
        </div>
        <div className="lp-hero__preview-wrapper">
          <div className="lp-hero__preview-glow" aria-hidden />
          <DashboardPreview />
          <div className="lp-hero__float lp-hero__float--timer">🍅 18:42 集中中</div>
          <div className="lp-hero__float lp-hero__float--streak">🔥 5日連続</div>
          <div className="lp-hero__float lp-hero__float--review">✓ 今週の振り返り 完了</div>
        </div>
      </div>

      <div className="lp-hero__loop-wrap">
        <div className="lp-hero__loop">
          <span className="lp-hero__loop-step lp-hero__loop-step--focus">集中</span>
          <PiArrowRightBold className="lp-hero__loop-arrow" aria-hidden />
          <span className="lp-hero__loop-step lp-hero__loop-step--review">振り返り</span>
          <PiArrowRightBold className="lp-hero__loop-arrow" aria-hidden />
          <span className="lp-hero__loop-step lp-hero__loop-step--grow">成長</span>
          <span className="lp-hero__loop-repeat" aria-hidden>
            <PiRepeatBold />
          </span>
        </div>
      </div>
    </section>
  );
};
