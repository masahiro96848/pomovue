import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

const STEPS = [
  {
    number: 1,
    title: "集中する",
    desc: "タスクを選んで25分のタイマーを開始。鳴るまでは、そのタスクだけに向き合う。",
    tone: "focus",
  },
  {
    number: 2,
    title: "積み上げる",
    desc: "終わった時間は自動で記録。カレンダーに今日やったことが残っていく。",
    tone: "focus",
  },
  {
    number: 3,
    title: "振り返る",
    desc: "週末に計画と実績を見比べる。うまくいった点とつまずいた点を一言メモする。",
    tone: "grow",
  },
  {
    number: 4,
    title: "翌週に活かす",
    desc: "メモをもとに来週の予定を立て直す。少しずつ見積もりのズレが小さくなる。",
    tone: "grow",
  },
] as const;

export const ConceptSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--white">
      <div ref={ref} className="lp-container lp-reveal">
        <h2 className="lp-section__heading">育つのは、ループを回すから。</h2>
        <p className="lp-section__subheading">
          集中 → 積み上げ → 振り返り → 成長。
          <br className="lp-br" />
          このサイクルを毎週回すたびに、時間の使い方が少しずつ育っていきます。
        </p>
        <div className="lp-concept__grid lp-stagger">
          {STEPS.map((step, i) => (
            <div key={step.number} className={`lp-concept__step lp-concept__step--${step.tone}`}>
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
        <p className="lp-concept__loop-note">1周するごとに、来週の自分は少しだけ計画上手になる。</p>
      </div>
    </section>
  );
};
