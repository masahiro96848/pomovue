import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

const STEPS = [
  {
    number: 1,
    emoji: "🍅",
    title: "集中する",
    desc: "ポモドーロタイマーで25分の深い集中。タスクに紐づけて実績を自動で記録。",
    tone: "focus",
  },
  {
    number: 2,
    emoji: "📊",
    title: "積み上げる",
    desc: "作業時間とポモドーロ数が積み上がる。カレンダーに今日の成果が残る。",
    tone: "focus",
  },
  {
    number: 3,
    emoji: "📝",
    title: "振り返る",
    desc: "週次レビューで計画と実績を比較。気づきを言葉にして、来週へつなぐ。",
    tone: "grow",
  },
  {
    number: 4,
    emoji: "🌱",
    title: "成長する",
    desc: "時間の使い方が少しずつ上達。来週はもっとうまく回せるようになる。",
    tone: "grow",
  },
] as const;

export const ConceptSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section">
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
              <span className="lp-concept__number">
                <span className="lp-concept__emoji" aria-hidden>
                  {step.emoji}
                </span>
                <span className="lp-concept__num">{step.number}</span>
              </span>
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
        <p className="lp-concept__loop-note">
          <span aria-hidden>🌱 → 🌿 → 🌳</span>
          ループを回すほど、あなたの一週間は育っていく。
        </p>
      </div>
    </section>
  );
};
