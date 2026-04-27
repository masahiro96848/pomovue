"use client";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

const FAQS = [
  {
    q: "Pomovue は無料で使えますか？",
    a: "はい、基本機能はすべて無料でお使いいただけます。Google アカウントがあればすぐに始められます。",
  },
  {
    q: "ポモドーロ・テクニックを知らなくても使えますか？",
    a: "もちろんです。25分集中 → 5分休憩のシンプルなサイクルなので、初めての方でもすぐに慣れます。タイマーの長さはカスタマイズも可能です。",
  },
  {
    q: "スマートフォンでも使えますか？",
    a: "Pomovue はレスポンシブ対応の Web アプリです。PC・タブレット・スマートフォンのブラウザからアクセスできます。",
  },
  {
    q: "データはどこに保存されますか？",
    a: "データは Supabase（クラウドデータベース）に安全に保存されます。お使いのデバイスが変わっても、ログインすればいつでもアクセスできます。",
  },
  {
    q: "週次レビューは必須ですか？",
    a: "必須ではありません。まずはタスク管理とポモドーロだけでも十分に活用できます。振り返りの習慣は、慣れてきたタイミングで始めるのがおすすめです。",
  },
];

export function FaqSection() {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--alt">
      <div ref={ref} className="lp-container lp-reveal">
        <h2 className="lp-section__heading">よくある質問</h2>
        <div className="lp-faq__list">
          {FAQS.map((faq) => (
            <details key={faq.q} className="lp-faq__item">
              <summary>{faq.q}</summary>
              <div className="lp-faq__answer">{faq.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
