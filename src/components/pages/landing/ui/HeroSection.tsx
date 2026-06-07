import {
  PiArrowRightBold,
  PiCalendarDotsDuotone,
  PiChartBarDuotone,
  PiGearDuotone,
  PiNotePencilDuotone,
  PiSealCheckFill,
  PiTargetDuotone,
} from "react-icons/pi";
import { Link } from "react-router";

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
      <div
        ref={ref}
        className="lp-container lp-hero__grid lp-reveal"
        style={{ position: "relative", zIndex: 1 }}
      >
        <div className="lp-hero__copy">
          <span className="lp-hero__badge">
            Grow + <span style={{ fontStyle: "italic" }}>Vie</span> = Grow
            <span style={{ fontStyle: "italic" }}>vie</span>
          </span>
          <h1 className="lp-hero__title">
            時間の使い方は、
            <br className="lp-br" />
            <span className="lp-hero__title-accent">振り返るほど育つ。</span>
          </h1>
          <p className="lp-hero__subtitle">
            集中して、記録して、振り返る。
            <br className="lp-br" />
            その繰り返しで成長が「見える」タイムトラッキングアプリ。
          </p>
          <div className="lp-hero__actions">
            <Link to="/login" className="lp-hero__cta-secondary">
              ログイン
            </Link>
            <Link to="/signup" className="lp-hero__cta">
              無料で始める
              <PiArrowRightBold />
            </Link>
          </div>
          <p className="lp-hero__note">
            <PiSealCheckFill className="lp-hero__note-icon" />
            Googleアカウントで30秒。クレジットカード不要。
          </p>
        </div>
        <div className="lp-hero__preview-wrapper">
          <DashboardPreview />
          <div className="lp-hero__float lp-hero__float--timer">🍅 18:42 集中中...</div>
          <div className="lp-hero__float lp-hero__float--streak">🔥 5日連続達成!</div>
          <div className="lp-hero__float lp-hero__float--review">
            <span className="lp-hero__float-leaf" aria-hidden>
              🌱
            </span>
            今週の振り返り完了
          </div>
        </div>
      </div>
    </section>
  );
};
