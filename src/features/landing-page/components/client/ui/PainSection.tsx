"use client";

import { PiChartBarDuotone, PiClockCountdownDuotone, PiSpiralDuotone } from "react-icons/pi";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

const PAINS = [
  {
    icon: <PiClockCountdownDuotone />,
    title: "何に時間を使ったか分からない",
    desc: "1日が終わると「何してたんだっけ？」という感覚。タスクの記録が残らず、振り返りようがない。",
  },
  {
    icon: <PiChartBarDuotone />,
    title: "見積もりがいつもズレる",
    desc: "「30分で終わるはず」が2時間に。実績データがないから、見積もり精度が上がらない。",
  },
  {
    icon: <PiSpiralDuotone />,
    title: "同じ失敗を繰り返す",
    desc: "先週も同じタスクで詰まった気がする。でも記録がないから、改善のしようがない。",
  },
];

export const PainSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--alt">
      <div ref={ref} className="lp-container lp-reveal">
        <h2 className="lp-section__heading">こんな経験、ありませんか？</h2>
        <p className="lp-section__subheading">
          時間管理ツールはたくさんあるけど、使い続けても「なんとなく変わらない」。
          それは、振り返る仕組みがないから。
        </p>
        <div className="lp-pain__grid">
          {PAINS.map((pain) => (
            <div key={pain.title} className="lp-pain__card">
              <div className="lp-pain__icon">{pain.icon}</div>
              <h3 className="lp-pain__title">{pain.title}</h3>
              <p className="lp-pain__desc">{pain.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
