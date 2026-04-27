"use client";

import {
  PiChartLineUpDuotone,
  PiKanbanDuotone,
  PiNotebookDuotone,
  PiTimerDuotone,
} from "react-icons/pi";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

const FEATURES = [
  {
    icon: <PiKanbanDuotone />,
    label: "Task Board",
    title: "かんばんでタスクを一望",
    desc: "TODO・進行中・完了の3カラムでタスクを管理。ドラッグ&ドロップで直感的にステータスを更新できます。カテゴリやラベルでの絞り込みも可能。",
    reverse: false,
  },
  {
    icon: <PiTimerDuotone />,
    label: "Pomodoro Timer",
    title: "ポモドーロで深い集中を",
    desc: "25分の集中と5分の休憩を繰り返すポモドーロ・テクニック。タスクに紐づけてタイマーを回せば、作業実績が自動で記録されます。",
    reverse: true,
  },
  {
    icon: <PiChartLineUpDuotone />,
    label: "Analytics",
    title: "データで見える時間の使い方",
    desc: "日別・週別のポモドーロ数、カテゴリ別の作業時間をグラフで可視化。自分の集中パターンが一目で分かります。",
    reverse: false,
  },
  {
    icon: <PiNotebookDuotone />,
    label: "Weekly Review",
    title: "週次レビューで成長を実感",
    desc: "毎週の振り返りテンプレートで「計画 vs 実績」を比較。良かった点・改善点を記録し、翌週のアクションにつなげます。",
    reverse: true,
  },
];

function FeatureItem({ feature }: { feature: (typeof FEATURES)[number] }) {
  const ref = useRevealOnScroll();

  return (
    <div
      ref={ref}
      className={`lp-feature__item lp-reveal ${feature.reverse ? "lp-feature__item--reverse" : ""}`}
    >
      <div>
        <div className="lp-feature__label">
          {feature.icon}
          {feature.label}
        </div>
        <h3 className="lp-feature__title">{feature.title}</h3>
        <p className="lp-feature__desc">{feature.desc}</p>
      </div>
      <div className="lp-feature__visual">
        <div
          className="flex items-center justify-center rounded-lg bg-gradient-to-br from-orange-50 to-amber-50"
          style={{ height: "12rem" }}
        >
          <span className="text-4xl text-orange-300">{feature.icon}</span>
        </div>
      </div>
    </div>
  );
}

export function FeatureSection() {
  return (
    <section className="lp-section lp-section--alt">
      <div className="lp-container">
        <h2 className="lp-section__heading">主な機能</h2>
        <p className="lp-section__subheading">
          タスク管理、集中、分析、振り返り。 4つの機能がひとつのアプリで完結します。
        </p>
        {FEATURES.map((feature) => (
          <FeatureItem key={feature.label} feature={feature} />
        ))}
      </div>
    </section>
  );
}
