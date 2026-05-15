"use client";

import { PiChartBarDuotone, PiClockCountdownDuotone, PiSpiralDuotone } from "react-icons/pi";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

const PAINS = [
  {
    icon: <PiClockCountdownDuotone />,
    title: "だらだらとタスクをこなしてしまう",
    desc: (
      <>
        締切はあるのに集中できず、気づけば時間だけが過ぎている。
        <br className="lp-br" />
        メリハリのない作業が続いてしまう。
      </>
    ),
  },
  {
    icon: <PiChartBarDuotone />,
    title: "何にどれだけ時間を使ったか分からない",
    desc: (
      <>
        1日が終わっても成果が見えない。
        <br className="lp-br" />
        記録がないから、自分の時間の使い方を把握できない。
      </>
    ),
  },
  {
    icon: <PiSpiralDuotone />,
    title: "毎週同じような過ごし方をしてしまう",
    desc: (
      <>
        うまくいったこと、つまずいたこと。
        <br className="lp-br" />
        振り返らないまま次の週に進むから、改善できない。
      </>
    ),
  },
];

export const PainSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--alt">
      <div ref={ref} className="lp-container lp-reveal">
        <h2 className="lp-section__heading pb-6">こんな経験、ありませんか？</h2>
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
