"use client";

import Link from "next/link";
import {
  PiArrowRightBold,
  PiChartLineUpDuotone,
  PiKanbanDuotone,
  PiNotebookDuotone,
  PiTimerDuotone,
} from "react-icons/pi";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

/* ─── Timer Mockup ────────────────────────────────────────────────────── */
const TimerMockup = () => {
  return (
    <div className="lp-mock-timer">
      <div className="lp-mock-timer__circle">
        <svg viewBox="0 0 140 140">
          <circle cx="70" cy="70" r="62" fill="none" stroke="#fed7aa" strokeWidth="6" />
          <circle
            cx="70"
            cy="70"
            r="62"
            fill="none"
            stroke="#f97316"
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
        <span className="lp-mock-timer__dot lp-mock-timer__dot--active" />
        <span className="lp-mock-timer__dot lp-mock-timer__dot--future" />
      </div>
      <div className="lp-mock-timer__controls">
        <span className="lp-mock-timer__btn">一時停止</span>
        <span className="lp-mock-timer__btn lp-mock-timer__btn--primary">停止</span>
      </div>
    </div>
  );
};

/* ─── Analytics Mockup ────────────────────────────────────────────────── */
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
    "#f5f5f4",
    "rgba(249,115,22,0.2)",
    "rgba(249,115,22,0.45)",
    "rgba(249,115,22,0.8)",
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
            style={{ height: `${h}%`, background: `rgba(249,115,22,${0.4 + h / 200})` }}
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
              {row.map((v, ci) => (
                <div
                  key={ci}
                  className="lp-mock-analytics__heatmap-cell"
                  style={{ background: intensityColors[v] }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ─── Review Mockup ───────────────────────────────────────────────────── */
const ReviewMockup = () => {
  return (
    <div className="lp-mock-review">
      <div className="lp-mock-review__header">
        <span className="lp-mock-review__title">📝 週次レビュー</span>
        <span className="lp-mock-review__date">4/21(月) 〜 4/27(日)</span>
      </div>
      <div className="lp-mock-review__stats">
        <div className="lp-mock-review__stat">
          <div className="lp-mock-review__stat-value" style={{ color: "#f97316" }}>
            24
          </div>
          <div className="lp-mock-review__stat-label">ポモドーロ</div>
        </div>
        <div className="lp-mock-review__stat">
          <div className="lp-mock-review__stat-value">10h</div>
          <div className="lp-mock-review__stat-label">作業時間</div>
        </div>
        <div className="lp-mock-review__stat">
          <div className="lp-mock-review__stat-value" style={{ color: "#22c55e" }}>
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
};

/* ─── Kanban Mockup (Week view — 7 columns) ──────────────────────────── */

const WEEK_COLUMNS = [
  {
    label: "月 5/12",
    cards: [{ title: "英語リスニング" }, { title: "企画書の作成" }],
  },
  {
    label: "火 5/13",
    isToday: true,
    cards: [{ title: "プレゼン資料作成" }, { title: "資格の過去問" }],
  },
  {
    label: "水 5/14",
    cards: [{ title: "読書30分" }],
  },
  {
    label: "木 5/15",
    cards: [{ title: "家計簿の整理" }, { title: "議事録のまとめ" }],
  },
  {
    label: "金 5/16",
    cards: [{ title: "部屋の掃除" }],
  },
  {
    label: "土 5/17",
    cards: [],
  },
  {
    label: "日 5/18",
    cards: [],
  },
];

const KanbanMockup = () => {
  return (
    <div style={{ padding: "1rem" }}>
      {/* Toolbar */}
      <div className="lp-preview__toolbar" style={{ marginBottom: "0.5rem" }}>
        <span className="lp-preview__goals-btn">ゴールを見る</span>
        <div className="lp-preview__segment">
          <span className="lp-preview__segment-btn">Today</span>
          <span className="lp-preview__segment-btn lp-preview__segment-btn--active">Week</span>
        </div>
      </div>
      {/* Week board */}
      <div className="lp-preview__board lp-preview__board--week">
        {WEEK_COLUMNS.map((col) => (
          <div
            key={col.label}
            className={`lp-preview__col ${col.isToday ? "lp-preview__col--today" : ""}`}
          >
            <div className="lp-preview__col-header">
              <div className="lp-preview__col-header-left">
                <span
                  className={`lp-preview__col-label ${col.isToday ? "lp-preview__col-label--today" : ""}`}
                >
                  {col.label}
                </span>
                <span className="lp-preview__col-count">{col.cards.length}</span>
              </div>
            </div>
            <div className="lp-preview__col-body">
              {col.cards.length > 0 ? (
                col.cards.map((card) => (
                  <div key={card.title} className="lp-preview__card">
                    <span className="lp-preview__card-title">{card.title}</span>
                  </div>
                ))
              ) : (
                <div className="lp-preview__col-empty">タスクなし</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ─── Feature Data ────────────────────────────────────────────────────── */
const FEATURES = [
  {
    icon: <PiKanbanDuotone />,
    label: "Task Board",
    title: "週間かんばんでタスクを一望",
    desc: "Today\u200B/\u200BWeekを切り替えて今日のタスクだけに集中することも、1週間を俯瞰することもできます。ドラッグ&ドロップでスケジュール変更も簡単。",
    mockup: <KanbanMockup />,
    reverse: false,
    fullWidth: true,
  },
  {
    icon: <PiTimerDuotone />,
    label: "Pomodoro Timer",
    title: "タスク連動のポモドーロタイマー",
    desc: "タスクを選んでタイマーを開始すると、25分の集中が終わったあと自動で実績を記録。4セット完了で長い休憩に入ります。",
    mockup: <TimerMockup />,
    reverse: true,
  },
  {
    icon: <PiChartLineUpDuotone />,
    label: "Insights",
    title: "データで見える集中パターン",
    desc: "アクティビティカレンダーで継続を可視化。曜日別の集中量、連続記録、累計ポモドーロ数から、自分の集中できる時間帯が一目で分かります。",
    mockup: <AnalyticsMockup />,
    reverse: false,
  },
  {
    icon: <PiNotebookDuotone />,
    label: "Weekly Review",
    title: "振り返りで、翌週はもっとうまく",
    desc: "計画と実績を自動集計し、良かった点や改善点を記録して来週のアクションにつなげます。振り返りの習慣が時間感覚を磨いていきます。",
    mockup: <ReviewMockup />,
    reverse: true,
    link: "/review",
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
        {"link" in feature && feature.link && (
          <Link href={feature.link as string} className="lp-feature__link">
            詳しく見る
            <PiArrowRightBold />
          </Link>
        )}
      </div>
      <div className="lp-feature__visual">{feature.mockup}</div>
    </div>
  );
};

export const FeatureSection = () => {
  return (
    <section className="lp-section lp-section--alt">
      <div className="lp-container">
        <h2 className="lp-section__heading">実際の画面をご覧ください</h2>
        <p className="lp-section__subheading">
          タスク管理、集中、分析、振り返り。4つの機能がひとつのアプリで完結します。
        </p>
        {FEATURES.map((feature) => (
          <FeatureItem key={feature.label} feature={feature} />
        ))}
      </div>
    </section>
  );
};
