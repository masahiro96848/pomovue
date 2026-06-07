import {
  PiCalendarDotsDuotone,
  PiChartLineUpDuotone,
  PiNotebookDuotone,
  PiTimerDuotone,
} from "react-icons/pi";

import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

import { CalendarMock } from "./CalendarMock";

const TimerMockup = () => (
  <div className="lp-mock-timer">
    <div className="lp-mock-timer__circle">
      <svg viewBox="0 0 140 140">
        <circle cx="70" cy="70" r="62" fill="none" stroke="#f6d8bf" strokeWidth="6" />
        <circle
          cx="70"
          cy="70"
          r="62"
          fill="none"
          stroke="#e8722a"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="389.56"
          strokeDashoffset="116.87"
          transform="rotate(-90 70 70)"
        />
      </svg>
      <div className="lp-mock-timer__time">
        18:42
        <small>集中タイム</small>
      </div>
    </div>
    <div className="lp-mock-timer__sessions">
      <span className="lp-mock-timer__dot lp-mock-timer__dot--done" />
      <span className="lp-mock-timer__dot lp-mock-timer__dot--done" />
      <span className="lp-mock-timer__dot lp-mock-timer__dot--done" />
      <span className="lp-mock-timer__dot lp-mock-timer__dot--active" />
    </div>
    <div className="lp-mock-timer__controls">
      <span className="lp-mock-timer__btn">一時停止</span>
      <span className="lp-mock-timer__btn lp-mock-timer__btn--primary">停止</span>
    </div>
  </div>
);

const AnalyticsMockup = () => {
  const bars = [40, 65, 55, 80, 70, 45, 30];
  const days = ["月", "火", "水", "木", "金", "土", "日"];

  const heatmapRows = [
    [0, 1, 2, 0, 3, 1, 2, 0, 1, 3, 2, 1],
    [1, 0, 3, 2, 1, 0, 1, 2, 3, 0, 1, 2],
    [2, 3, 1, 0, 2, 1, 0, 3, 1, 2, 0, 1],
    [0, 1, 0, 2, 3, 2, 1, 0, 2, 1, 3, 2],
    [1, 2, 1, 3, 0, 1, 2, 1, 0, 3, 2, 0],
  ];
  const intensityColors = [
    "#f0efed",
    "rgba(107,168,58,0.25)",
    "rgba(107,168,58,0.5)",
    "rgba(107,168,58,0.85)",
  ];

  return (
    <div className="lp-mock-analytics">
      <div className="lp-mock-analytics__stats">
        <div className="lp-mock-analytics__stat">
          <div className="lp-mock-analytics__stat-value">247</div>
          <div className="lp-mock-analytics__stat-label">Total Pomos</div>
        </div>
        <div className="lp-mock-analytics__stat">
          <div className="lp-mock-analytics__stat-value">103h</div>
          <div className="lp-mock-analytics__stat-label">Total Time</div>
        </div>
      </div>
      <div className="lp-mock-analytics__chart">
        {bars.map((h, i) => (
          <div
            key={i}
            className="lp-mock-analytics__bar"
            style={{ height: `${h}%`, background: `rgba(107,168,58,${0.45 + h / 220})` }}
          />
        ))}
      </div>
      <div className="lp-mock-analytics__chart-labels">
        {days.map((d) => (
          <span key={d} className="lp-mock-analytics__chart-label">
            {d}
          </span>
        ))}
      </div>
      <div style={{ marginTop: "0.75rem" }}>
        <div className="lp-mock-analytics__heatmap">
          {heatmapRows.map((row, ri) => (
            <div key={ri} className="lp-mock-analytics__heatmap-row">
              {row.map((value, ci) => (
                <div
                  key={ci}
                  className="lp-mock-analytics__heatmap-cell"
                  style={{ background: intensityColors[value] }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ReviewMockup = () => (
  <div className="lp-mock-review">
    <div className="lp-mock-review__header">
      <span className="lp-mock-review__title">📝 週次レビュー</span>
      <span className="lp-mock-review__date">4/21(月) 〜 4/27(日)</span>
    </div>
    <div className="lp-mock-review__stats">
      <div className="lp-mock-review__stat">
        <div className="lp-mock-review__stat-value" style={{ color: "#e8722a" }}>
          24
        </div>
        <div className="lp-mock-review__stat-label">ポモドーロ</div>
      </div>
      <div className="lp-mock-review__stat">
        <div className="lp-mock-review__stat-value">10h</div>
        <div className="lp-mock-review__stat-label">作業時間</div>
      </div>
      <div className="lp-mock-review__stat">
        <div className="lp-mock-review__stat-value" style={{ color: "#4a7c3f" }}>
          92%
        </div>
        <div className="lp-mock-review__stat-label">達成率</div>
      </div>
    </div>
    <div className="lp-mock-review__sections">
      <div className="lp-mock-review__section">
        <div className="lp-mock-review__section-title">良かったこと</div>
        <div className="lp-mock-review__section-text">
          朝イチの英語学習で集中できた。タスクの細分化で見積もり精度が向上。
        </div>
      </div>
      <div className="lp-mock-review__section">
        <div className="lp-mock-review__section-title">改善すること</div>
        <div className="lp-mock-review__section-text">
          午後に集中力が落ちがち。休憩を意識的に取り、朝の時間をもっと活用する。
        </div>
      </div>
    </div>
  </div>
);

const FEATURES = [
  {
    icon: <PiCalendarDotsDuotone />,
    label: "Calendar",
    title: "カレンダーで一日を時間割にする",
    desc: (
      <>
        時間軸の上にタスクを配置して、今日の予定を一望。
        <br className="lp-br" />
        ドラッグ&ドロップで開始時刻も長さも直感的に調整できます。
      </>
    ),
    mockup: <CalendarMock showInbox />,
    reverse: false,
    fullWidth: true,
  },
  {
    icon: <PiTimerDuotone />,
    label: "Pomodoro Timer",
    title: "タスク連動のポモドーロタイマー",
    desc: (
      <>
        タスクを選んでタイマーを開始。25分の集中が終わると自動で実績を記録。
        <br className="lp-br" />
        集中度を記録すれば、休憩も次のポモドーロも自分のペースで進められます。
      </>
    ),
    mockup: <TimerMockup />,
    reverse: true,
  },
  {
    icon: <PiChartLineUpDuotone />,
    label: "Insights",
    title: "データで見える集中パターン",
    desc: (
      <>
        アクティビティカレンダーで継続を可視化。
        <br className="lp-br" />
        曜日別の集中量や連続記録から、自分の集中パターンが見えてきます。
      </>
    ),
    mockup: <AnalyticsMockup />,
    reverse: false,
  },
  {
    icon: <PiNotebookDuotone />,
    label: "Weekly Review",
    title: "振り返りで、翌週はもっとうまく",
    desc: (
      <>
        計画と実績を自動集計し、良かった点や改善点を記録。
        <br className="lp-br" />
        来週のアクションにつなげる振り返りが、時間感覚を磨きます。
      </>
    ),
    mockup: <ReviewMockup />,
    reverse: true,
  },
];

const FeatureItem = ({ feature }: { feature: (typeof FEATURES)[number] }) => {
  const ref = useRevealOnScroll();
  const isFullWidth = "fullWidth" in feature && feature.fullWidth;

  return (
    <div
      ref={ref}
      className={`lp-feature__item lp-reveal ${feature.reverse ? "lp-feature__item--reverse" : ""} ${isFullWidth ? "lp-feature__item--full" : ""}`}
    >
      <div>
        <div className="lp-feature__label">
          {feature.icon}
          {feature.label}
        </div>
        <h3 className="lp-feature__title">{feature.title}</h3>
        {"desc" in feature && feature.desc && <p className="lp-feature__desc">{feature.desc}</p>}
      </div>
      <div className="lp-feature__visual">{feature.mockup}</div>
    </div>
  );
};

export const FeatureSection = () => (
  <section className="lp-section lp-section--alt">
    <div className="lp-container">
      {FEATURES.map((feature) => (
        <FeatureItem key={feature.label} feature={feature} />
      ))}
    </div>
  </section>
);
