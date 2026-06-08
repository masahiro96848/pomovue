import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

const STEPS = [
  {
    number: 1,
    title: "集中する",
    desc: "タスクを選んで25分のタイマーを開始。鳴るまでは、そのタスクだけに向き合う。",
    tone: "focus",
    pos: "tl",
  },
  {
    number: 2,
    title: "積み上げる",
    desc: "終わった時間は自動で記録。カレンダーに今日やったことが残っていく。",
    tone: "focus",
    pos: "tr",
  },
  {
    number: 3,
    title: "振り返る",
    desc: "週末に計画と実績を見比べる。うまくいった点とつまずいた点を一言メモする。",
    tone: "grow",
    pos: "br",
  },
  {
    number: 4,
    title: "翌週に活かす",
    desc: "メモをもとに来週の予定を立て直す。少しずつ見積もりのズレが小さくなる。",
    tone: "grow",
    pos: "bl",
  },
] as const;

const CycleHub = () => (
  <div className="lp-cycle__center">
    <svg className="lp-cycle__svg" viewBox="0 0 300 300" aria-hidden>
      <circle className="lp-cycle__track" cx="150" cy="150" r="120" />
      <g className="lp-cycle__sweep">
        <path className="lp-cycle__sweep-arc" d="M150 30 A120 120 0 0 1 270 150" />
        <path className="lp-cycle__sweep-head" d="M270 168 L259 148 L281 148 Z" />
      </g>
    </svg>
    <div className="lp-cycle__hub">
      <span className="lp-cycle__hub-icon" aria-hidden>
        🌳
      </span>
      <span className="lp-cycle__hub-title">成長</span>
      <span className="lp-cycle__hub-sub">毎週くり返す</span>
    </div>
  </div>
);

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
        <div className="lp-cycle">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className={`lp-cycle__node lp-cycle__node--${step.pos} lp-cycle__node--${step.tone}`}
            >
              <span className="lp-cycle__node-num">{step.number}</span>
              <div className="lp-cycle__node-body">
                <h3 className="lp-cycle__node-title">{step.title}</h3>
                <p className="lp-cycle__node-desc">{step.desc}</p>
              </div>
            </div>
          ))}
          <CycleHub />
        </div>
        <p className="lp-concept__loop-note">1周するごとに、来週の自分は少しだけ計画上手になる。</p>
      </div>
    </section>
  );
};
