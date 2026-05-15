"use client";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

const STEPS = [
  {
    number: 1,
    title: "計画する",
    desc: "週の始めにタスクをかんばんボードへ。優先度を決めて日付に割り当て。",
  },
  {
    number: 2,
    title: "集中する",
    desc: "ポモドーロタイマーで25分の深い集中。タスクに紐づけて実績を自動記録。",
  },
  {
    number: 3,
    title: "積み上げ",
    desc: "ポモドーロ数・作業時間の積み上げ。アクティビティカレンダーで継続を可視化。",
  },
  {
    number: 4,
    title: "振り返る",
    desc: "週次レビューで計画 vs 実績を比較。改善点を書き出し、来週に活かす。",
  },
];

export const ConceptSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--alt">
      <div ref={ref} className="lp-container lp-reveal">
        <h2 className="lp-section__heading">Pomovue のコアサイクル</h2>
        <p className="lp-section__subheading">
          4つのステップを毎週回すだけ。
          <br className="lp-br" />
          繰り返すことで、毎週の過ごし方が少しずつ変わっていきます。
        </p>
        <div className="lp-concept__grid lp-stagger">
          {STEPS.map((step, i) => (
            <div key={step.number} className="lp-concept__step">
              <span className="lp-concept__number">{step.number}</span>
              <h3 className="lp-concept__step-title">{step.title}</h3>
              <p className="lp-concept__step-desc">{step.desc}</p>
              {i < STEPS.length - 1 && (
                <span className="lp-concept__arrow" aria-hidden>
                  →
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
