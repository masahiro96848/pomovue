"use client";

import Link from "next/link";
import { PiArrowRightBold } from "react-icons/pi";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

function DashboardPreview() {
  const columns = [
    {
      title: "TODO",
      color: "#78716c",
      cards: [
        { title: "LP デザイン作成", meta: "25min x 2" },
        { title: "API 設計レビュー", meta: "25min x 1" },
      ],
    },
    {
      title: "IN PROGRESS",
      color: "#f97316",
      cards: [{ title: "認証機能の実装", meta: "25min x 3" }],
    },
    {
      title: "DONE",
      color: "#22c55e",
      cards: [
        { title: "DB スキーマ設計", meta: "25min x 4" },
        { title: "環境構築", meta: "25min x 2" },
      ],
    },
  ];

  return (
    <div className="lp-hero__preview">
      <div className="lp-preview__header">
        <span className="lp-preview__dot" style={{ backgroundColor: "#ef4444" }} />
        <span className="lp-preview__dot" style={{ backgroundColor: "#eab308" }} />
        <span className="lp-preview__dot" style={{ backgroundColor: "#22c55e" }} />
      </div>
      <div className="lp-preview__body">
        <div className="lp-preview__grid">
          {columns.map((col) => (
            <div key={col.title} className="lp-preview__column">
              <div
                className="lp-preview__column-title"
                style={{ borderColor: col.color, color: col.color }}
              >
                {col.title}
              </div>
              {col.cards.map((card) => (
                <div key={card.title} className="lp-preview__card">
                  <div className="lp-preview__card-title">{card.title}</div>
                  <div className="lp-preview__card-meta">{card.meta}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HeroSection() {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-hero">
      <div ref={ref} className="lp-container lp-reveal">
        <span className="lp-hero__badge">Pomodoro + Review</span>
        <h1 className="lp-hero__title">
          毎週、少しずつ、
          <br />
          <span className="lp-hero__title-accent">時間の使い方がうまくなる。</span>
        </h1>
        <p className="lp-hero__subtitle">
          ポモドーロで集中し、タスクを記録し、週次で振り返る。
          <br />
          Pomovue は「計画 → 実行 → 蓄積 → 振り返り」のサイクルで
          あなたの時間感覚を磨くタイムトラッカーです。
        </p>
        <Link href="/login" className="lp-hero__cta">
          無料で始める
          <PiArrowRightBold />
        </Link>
        <DashboardPreview />
      </div>
    </section>
  );
}
