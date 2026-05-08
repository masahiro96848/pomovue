"use client";

import Link from "next/link";
import {
  PiArrowRightBold,
  PiChartBarDuotone,
  PiGearDuotone,
  PiKanbanDuotone,
  PiNotePencilDuotone,
  PiTargetDuotone,
} from "react-icons/pi";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

const DashboardPreview = () => {
  const columns = [
    {
      title: "未割当",
      color: "#78716c",
      count: 2,
      cards: [
        {
          title: "LP デザイン作成",
          goal: "Pomovue 開発",
          goalColor: "#f97316",
          pomos: "0/2",
          done: false,
        },
        {
          title: "API 設計レビュー",
          goal: "Pomovue 開発",
          goalColor: "#f97316",
          pomos: "0/1",
          done: false,
        },
      ],
    },
    {
      title: "今日 5/5(月)",
      color: "#f97316",
      count: 1,
      isToday: true,
      cards: [
        {
          title: "認証機能の実装",
          goal: "Pomovue 開発",
          goalColor: "#f97316",
          pomos: "2/3",
          done: false,
        },
      ],
    },
    {
      title: "5/6(火)",
      color: "#78716c",
      count: 1,
      cards: [
        {
          title: "テスト作成",
          goal: "Pomovue 開発",
          goalColor: "#f97316",
          pomos: "0/2",
          done: false,
        },
      ],
    },
    {
      title: "完了",
      color: "#22c55e",
      count: 2,
      cards: [
        {
          title: "DB スキーマ設計",
          goal: "Pomovue 開発",
          goalColor: "#f97316",
          pomos: "4/4",
          done: true,
        },
        { title: "環境構築", goal: "インフラ", goalColor: "#3b82f6", pomos: "2/2", done: true },
      ],
    },
  ];

  return (
    <div className="lp-hero__preview">
      <div className="lp-preview__header">
        <span className="lp-preview__dot" style={{ backgroundColor: "#ef4444" }} />
        <span className="lp-preview__dot" style={{ backgroundColor: "#eab308" }} />
        <span className="lp-preview__dot" style={{ backgroundColor: "#22c55e" }} />
        <span className="lp-preview__title-bar">Pomovue - タスク</span>
      </div>
      <div className="lp-preview__layout">
        <div className="lp-preview__sidebar">
          <div className="lp-preview__sidebar-brand">P</div>
          <nav className="lp-preview__sidebar-nav">
            <span className="lp-preview__sidebar-icon lp-preview__sidebar-icon--active">
              <PiKanbanDuotone />
            </span>
            <span className="lp-preview__sidebar-icon">
              <PiTargetDuotone />
            </span>
            <span className="lp-preview__sidebar-icon">
              <PiNotePencilDuotone />
            </span>
            <span className="lp-preview__sidebar-icon">
              <PiChartBarDuotone />
            </span>
            <span className="lp-preview__sidebar-icon">
              <PiGearDuotone />
            </span>
          </nav>
        </div>
        <div className="lp-preview__main">
          <div className="lp-preview__page-header">
            <span className="lp-preview__page-title">タスク</span>
            <div className="lp-preview__stats">
              <span className="lp-preview__stat lp-preview__stat--streak">🔥 5日連続</span>
              <span className="lp-preview__stat">🍅 8 / 12回</span>
            </div>
          </div>
          <div className="lp-preview__grid lp-preview__grid--4col">
            {columns.map((col) => (
              <div
                key={col.title}
                className={`lp-preview__column ${col.isToday ? "lp-preview__column--today" : ""}`}
              >
                <div
                  className="lp-preview__column-title"
                  style={{ borderColor: col.color, color: col.color }}
                >
                  {col.title}
                  <span className="lp-preview__column-count" style={{ background: col.color }}>
                    {col.count}
                  </span>
                </div>
                {col.cards.map((card) => (
                  <div key={card.title} className="lp-preview__card">
                    <div className="lp-preview__card-row">
                      <span
                        className={`lp-preview__card-checkbox ${card.done ? "lp-preview__card-checkbox--done" : ""}`}
                      />
                      <span
                        className={`lp-preview__card-title ${card.done ? "lp-preview__card-title--done" : ""}`}
                      >
                        {card.title}
                      </span>
                    </div>
                    <div className="lp-preview__card-meta">
                      <span className="lp-preview__card-goal">
                        <span
                          className="lp-preview__card-dot"
                          style={{ backgroundColor: card.goalColor }}
                        />
                        {card.goal}
                      </span>
                      <span>🍅 {card.pomos}</span>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const HeroSection = () => {
  const ref = useRevealOnScroll(0.05);

  return (
    <section className="lp-hero">
      <div ref={ref} className="lp-container lp-reveal" style={{ position: "relative", zIndex: 1 }}>
        <span className="lp-hero__badge">Pomodoro + Review = Pomovue</span>
        <h1 className="lp-hero__title">
          毎週、少しずつ、
          <br />
          <span className="lp-hero__title-accent">時間の使い方がうまくなる。</span>
        </h1>
        <p className="lp-hero__subtitle">
          ポモドーロで集中し、タスクを記録し、週次で振り返る。
          「計画→実行→蓄積→振り返り」のサイクルで、あなたの時間感覚を磨くタイムトラッカー。
        </p>
        <div className="lp-hero__actions">
          <Link href="/login" className="lp-hero__cta-secondary">
            ログイン
          </Link>
          <Link href="/signup" className="lp-hero__cta">
            無料で始める
            <PiArrowRightBold />
          </Link>
        </div>
        <div className="lp-hero__preview-wrapper">
          <DashboardPreview />
          <div className="lp-hero__float lp-hero__float--timer">🍅 18:42 集中中...</div>
          <div className="lp-hero__float lp-hero__float--streak">🔥 5日連続達成!</div>
          <div className="lp-hero__float lp-hero__float--review">📝 週次レビュー完了</div>
        </div>
      </div>
    </section>
  );
};
