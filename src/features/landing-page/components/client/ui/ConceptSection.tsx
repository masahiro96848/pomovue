"use client";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

const STEPS = [
  {
    number: 1,
    title: "計画する",
    desc: "今週やるべきタスクをリストアップ。優先度を決めて、かんばんボードに並べる。",
  },
  {
    number: 2,
    title: "集中する",
    desc: "ポモドーロタイマーで25分間の深い集中。タスクに紐づけて自動で実績を記録。",
  },
  {
    number: 3,
    title: "蓄積する",
    desc: "完了タスク・ポモドーロ数・作業時間が自動で蓄積。日別・週別のデータが溜まっていく。",
  },
  {
    number: 4,
    title: "振り返る",
    desc: "週次レビューで「計画 vs 実績」を比較。良かった点・改善点を書き出し、来週に活かす。",
  },
];

export function ConceptSection() {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section">
      <div ref={ref} className="lp-container lp-reveal">
        <h2 className="lp-section__heading">Pomovue のコアサイクル</h2>
        <p className="lp-section__subheading">
          4つのステップを毎週回すだけ。
          シンプルなループが、あなたの時間感覚を少しずつ磨いていきます。
        </p>
        <div className="lp-concept__grid">
          {STEPS.map((step) => (
            <div key={step.number} className="lp-concept__step">
              <span className="lp-concept__number">{step.number}</span>
              <div>
                <h3 className="lp-concept__step-title">{step.title}</h3>
                <p className="lp-concept__step-desc">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
