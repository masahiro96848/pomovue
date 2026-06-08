import { PiChartLineUpDuotone, PiFlameDuotone, PiTargetDuotone } from "react-icons/pi";

import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

const WEEKS = [
  { label: "W1", height: 32, stage: "🌱" },
  { label: "W2", height: 44, stage: "" },
  { label: "W3", height: 53, stage: "" },
  { label: "W4", height: 66, stage: "🌿" },
  { label: "W5", height: 80, stage: "" },
  { label: "W6", height: 95, stage: "🌳" },
] as const;

const POINTS = [
  { icon: <PiChartLineUpDuotone />, text: "週ごとの集中量とポモドーロ数の推移" },
  { icon: <PiFlameDuotone />, text: "続けるほど伸びる、連続記録のストリーク" },
  { icon: <PiTargetDuotone />, text: "計画と実績の差から見えてくる改善点" },
] as const;

const MILESTONES = [
  { icon: "🌱", label: "芽生え", done: true, current: false },
  { icon: "🌿", label: "成長", done: true, current: false },
  { icon: "🌳", label: "大樹", done: false, current: true },
] as const;

const StreakBanner = () => (
  <div className="lp-growth__streak">
    <span className="lp-growth__streak-flame" aria-hidden>
      🔥
    </span>
    <div className="lp-growth__streak-body">
      <span className="lp-growth__streak-count">
        12<small>日連続</small>
      </span>
      <span className="lp-growth__streak-sub">自己ベスト更新まであと6日</span>
    </div>
    <div className="lp-growth__milestones">
      {MILESTONES.map((milestone) => (
        <span
          key={milestone.icon}
          className={`lp-growth__milestone ${milestone.done ? "lp-growth__milestone--done" : ""} ${milestone.current ? "lp-growth__milestone--current" : ""}`}
        >
          <span className="lp-growth__milestone-icon" aria-hidden>
            {milestone.icon}
          </span>
          <span className="lp-growth__milestone-label">{milestone.label}</span>
        </span>
      ))}
    </div>
  </div>
);

const GrowthChart = () => (
  <div className="lp-growth__chart">
    <StreakBanner />
    <div className="lp-growth__chart-head">
      <span className="lp-growth__chart-title">週次の集中量</span>
      <span className="lp-growth__chart-badge">+12% ↑</span>
    </div>
    <div className="lp-growth__bars">
      {WEEKS.map((week) => (
        <div key={week.label} className="lp-growth__bar-col">
          {week.stage && (
            <span className="lp-growth__bar-stage" aria-hidden>
              {week.stage}
            </span>
          )}
          <div className="lp-growth__bar" style={{ height: `${week.height}%` }} />
          <span className="lp-growth__bar-label">{week.label}</span>
        </div>
      ))}
    </div>
    <div className="lp-growth__stats">
      <div className="lp-growth__stat">
        <span className="lp-growth__stat-value">18日</span>
        <span className="lp-growth__stat-label">最長記録</span>
      </div>
      <div className="lp-growth__stat">
        <span className="lp-growth__stat-value">14.5h</span>
        <span className="lp-growth__stat-label">今週の集中</span>
      </div>
      <div className="lp-growth__stat">
        <span className="lp-growth__stat-value">92%</span>
        <span className="lp-growth__stat-label">達成率</span>
      </div>
    </div>
  </div>
);

export const GrowthSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--growth">
      <div ref={ref} className="lp-container lp-reveal">
        <div className="lp-growth">
          <div className="lp-growth__content">
            <span className="lp-growth__eyebrow">Growvie の違い</span>
            <h2 className="lp-growth__heading">
              集中を助けるアプリは多い。
              <br className="lp-br" />
              <span className="lp-growth__heading-accent">成長を見せる</span>のは、
              <span className="lp-growth__brand">Growvie</span>。
            </h2>
            <p className="lp-growth__desc">
              タイマーやタスク管理は「今」を助けてくれる。Growvie
              はそこに記録と振り返りを重ねて、あなたの時間の使い方が「どう育ってきたか」を可視化します。
            </p>
            <ul className="lp-growth__points">
              {POINTS.map((point) => (
                <li key={point.text} className="lp-growth__point">
                  <span className="lp-growth__point-icon" aria-hidden>
                    {point.icon}
                  </span>
                  {point.text}
                </li>
              ))}
            </ul>
          </div>
          <GrowthChart />
        </div>
      </div>
    </section>
  );
};
