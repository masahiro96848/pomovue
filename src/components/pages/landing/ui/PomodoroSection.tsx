import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

const TimerVisual = () => (
  <div className="lp-pomodoro__timer-wrap">
    <div>
      <div className="lp-pomodoro__timer">
        <svg viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="90" className="lp-pomodoro__timer-bg" />
          <circle cx="100" cy="100" r="90" className="lp-pomodoro__timer-progress" />
        </svg>
        <div className="lp-pomodoro__timer-center">
          <span className="lp-pomodoro__timer-time">18:42</span>
          <span className="lp-pomodoro__timer-label">集中タイム</span>
        </div>
      </div>
      <div className="lp-pomodoro__sessions">
        <span className="lp-pomodoro__session-dot lp-pomodoro__session-dot--done">&#10003;</span>
        <span className="lp-pomodoro__session-dot lp-pomodoro__session-dot--done">&#10003;</span>
        <span className="lp-pomodoro__session-dot lp-pomodoro__session-dot--done">&#10003;</span>
        <span className="lp-pomodoro__session-dot lp-pomodoro__session-dot--active">4</span>
        <span className="lp-pomodoro__session-note">今日の記録</span>
      </div>
    </div>
  </div>
);

export const PomodoroSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--white">
      <div ref={ref} className="lp-container lp-reveal">
        <h2 className="lp-section__heading">ポモドーロ・テクニックとは？</h2>
        <p className="lp-section__subheading">
          1980年代にイタリアで生まれた世界中で愛される時間管理メソッドです。
          <br />
          短い集中と休憩を繰り返すだけで、驚くほど生産性が上がります。
        </p>
        <div className="lp-pomodoro">
          <TimerVisual />
          <div className="lp-pomodoro__content">
            <h3>シンプルな3ステップ</h3>
            <div className="lp-pomodoro__steps">
              <div className="lp-pomodoro__step">
                <span
                  className="lp-pomodoro__step-icon"
                  style={{ background: "#fdeee2", color: "#e8722a" }}
                >
                  🍅
                </span>
                <div className="lp-pomodoro__step-text">
                  <strong>25分間、一つのタスクに集中</strong>
                  <span>
                    タイマーが鳴るまで、他のことは一切しない。
                    <br />
                    これが深い集中を生む秘訣。
                  </span>
                </div>
              </div>
              <div className="lp-pomodoro__step">
                <span
                  className="lp-pomodoro__step-icon"
                  style={{ background: "#fdf0df", color: "#d2691e" }}
                >
                  ☕
                </span>
                <div className="lp-pomodoro__step-text">
                  <strong>区切りがついたら5分の休憩</strong>
                  <span>
                    休憩も次のポモドーロも自動では始まらない。
                    <br />
                    リズムは自分のペースでコントロールできる。
                  </span>
                </div>
              </div>
              <div className="lp-pomodoro__step">
                <span
                  className="lp-pomodoro__step-icon"
                  style={{ background: "#fdeee2", color: "#c25a1c" }}
                >
                  🎊
                </span>
                <div className="lp-pomodoro__step-text">
                  <strong>繰り返して、記録を積み上げる</strong>
                  <span>
                    集中と休憩のサイクルを回して成果が積み上がる。
                    <br />
                    週次レビューで振り返れば、自分の成長が見える。
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
