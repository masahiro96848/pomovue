const WEEKS = [
  { label: "W1", height: 32, stage: "🌱" },
  { label: "W2", height: 44, stage: "" },
  { label: "W3", height: 53, stage: "" },
  { label: "W4", height: 66, stage: "🌿" },
  { label: "W5", height: 80, stage: "" },
  { label: "W6", height: 95, stage: "🌳" },
] as const;

const STATS = [
  { value: "12日", label: "連続記録" },
  { value: "14.5h", label: "今週の集中" },
  { value: "92%", label: "達成率" },
] as const;

const REVIEW_ROWS = [
  { tone: "good", tag: "良", text: "朝の英語学習で集中できた" },
  { tone: "improve", tag: "改", text: "午後は休憩を意識して取る" },
] as const;

export const ReviewGrowthMock = () => (
  <div className="lp-hero-rg">
    <div className="lp-hero-rg__head">
      <span className="lp-hero-rg__title">📈 今週の成長</span>
      <span className="lp-hero-rg__badge">+12% ↑</span>
    </div>

    <div className="lp-hero-rg__bars">
      {WEEKS.map((week) => (
        <div key={week.label} className="lp-hero-rg__bar-col">
          {week.stage && (
            <span className="lp-hero-rg__bar-stage" aria-hidden>
              {week.stage}
            </span>
          )}
          <div className="lp-hero-rg__bar" style={{ height: `${week.height}%` }} />
          <span className="lp-hero-rg__bar-label">{week.label}</span>
        </div>
      ))}
    </div>

    <div className="lp-hero-rg__stats">
      {STATS.map((stat) => (
        <div key={stat.label} className="lp-hero-rg__stat">
          <span className="lp-hero-rg__stat-value">{stat.value}</span>
          <span className="lp-hero-rg__stat-label">{stat.label}</span>
        </div>
      ))}
    </div>

    <div className="lp-hero-rg__review">
      <span className="lp-hero-rg__review-title">📝 週次振り返り</span>
      {REVIEW_ROWS.map((row) => (
        <div key={row.tag} className="lp-hero-rg__review-row">
          <span className={`lp-hero-rg__review-tag lp-hero-rg__review-tag--${row.tone}`}>
            {row.tag}
          </span>
          {row.text}
        </div>
      ))}
    </div>
  </div>
);
