"use client";

import Link from "next/link";
import {
  PiArrowRightBold,
  PiChartBarDuotone,
  PiGearDuotone,
  PiKanbanDuotone,
  PiNotePencilDuotone,
  PiPlusBold,
  PiTargetDuotone,
} from "react-icons/pi";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

/* ─── Types ───────────────────────────────────────────────────────────── */

type PreviewCard = {
  title: string;
  goalName?: string;
  goalColor?: string;
  pomos?: string;
  done?: boolean;
};

type PreviewColumn = {
  label: string;
  count: number;
  isToday?: boolean;
  isDone?: boolean;
  cards: PreviewCard[];
};

/* ─── Data ────────────────────────────────────────────────────────────── */

const TODAY_COLUMNS: PreviewColumn[] = [
  {
    label: "今日 5/13(火)",
    count: 3,
    isToday: true,
    cards: [
      { title: "英語リスニング", goalName: "英語学習", goalColor: "#3b82f6", pomos: "1/2" },
      { title: "企画書の作成", goalName: "仕事効率化", goalColor: "#22c55e", pomos: "0/3" },
      { title: "プレゼン資料作成", goalName: "仕事効率化", goalColor: "#22c55e", pomos: "0/2" },
    ],
  },
  {
    label: "完了",
    count: 2,
    isDone: true,
    cards: [
      { title: "資格の過去問", done: true },
      { title: "読書30分", done: true },
    ],
  },
];

/* ─── Card ────────────────────────────────────────────────────────────── */

const PreviewCardItem = ({ card, compact }: { card: PreviewCard; compact?: boolean }) => {
  return (
    <div className="lp-preview__card">
      <span className={`lp-preview__card-title ${card.done ? "lp-preview__card-title--done" : ""}`}>
        {card.title}
      </span>
      {!compact && !card.done && (
        <div className="lp-preview__card-meta">
          {card.goalName && (
            <span
              className="lp-preview__card-badge"
              style={{
                backgroundColor: `${card.goalColor}18`,
                color: card.goalColor,
              }}
            >
              {card.goalName}
            </span>
          )}
          {card.pomos && <span className="lp-preview__card-pomos">🍅 {card.pomos}</span>}
        </div>
      )}
    </div>
  );
};

/* ─── Column ──────────────────────────────────────────────────────────── */

const PreviewColumnItem = ({ column }: { column: PreviewColumn }) => {
  return (
    <div
      className={`lp-preview__col ${column.isToday ? "lp-preview__col--today" : ""} ${column.isDone ? "lp-preview__col--done" : ""}`}
    >
      <div className="lp-preview__col-header">
        <div className="lp-preview__col-header-left">
          <span
            className={`lp-preview__col-label ${column.isToday ? "lp-preview__col-label--today" : ""} ${column.isDone ? "lp-preview__col-label--done" : ""}`}
          >
            {column.label}
          </span>
          <span className="lp-preview__col-count">{column.count}</span>
        </div>
        {!column.isDone && (
          <span className="lp-preview__col-add">
            <PiPlusBold />
          </span>
        )}
      </div>
      <div className="lp-preview__col-body">
        {column.cards.map((card) => (
          <PreviewCardItem key={card.title} card={card} compact={column.isDone ?? false} />
        ))}
      </div>
    </div>
  );
};

/* ─── Dashboard Preview ───────────────────────────────────────────────── */

const DashboardPreview = () => {
  return (
    <div className="lp-hero__preview">
      {/* Browser chrome */}
      <div className="lp-preview__header">
        <span className="lp-preview__dot" style={{ backgroundColor: "#ef4444" }} />
        <span className="lp-preview__dot" style={{ backgroundColor: "#eab308" }} />
        <span className="lp-preview__dot" style={{ backgroundColor: "#22c55e" }} />
        <span className="lp-preview__title-bar">Pomovue - タスク</span>
      </div>

      <div className="lp-preview__layout">
        {/* Sidebar */}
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

        {/* Main content */}
        <div className="lp-preview__main">
          {/* Page header */}
          <div className="lp-preview__page-header">
            <div>
              <span className="lp-preview__page-label">TASKS</span>
              <span className="lp-preview__page-title">タスク</span>
            </div>
            <div className="lp-preview__stats">
              <span className="lp-preview__stat lp-preview__stat--streak">🔥 5日連続</span>
              <span className="lp-preview__stat">🍅 8回 ⏱ 3h20m</span>
            </div>
          </div>

          {/* Segment control + goals button */}
          <div className="lp-preview__toolbar">
            <span className="lp-preview__goals-btn">ゴールを見る</span>
            <div className="lp-preview__segment">
              <span className="lp-preview__segment-btn lp-preview__segment-btn--active">Today</span>
              <span className="lp-preview__segment-btn">Week</span>
            </div>
          </div>

          {/* Today board: 2-column grid */}
          <div className="lp-preview__board lp-preview__board--today">
            {TODAY_COLUMNS.map((col) => (
              <PreviewColumnItem key={col.label} column={col} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─── Hero Section ────────────────────────────────────────────────────── */

export const HeroSection = () => {
  const ref = useRevealOnScroll(0.05);
  const description = "計画->集中->積み上げ->振り返りのサイクルで";

  return (
    <section className="lp-hero">
      <div ref={ref} className="lp-container lp-reveal" style={{ position: "relative", zIndex: 1 }}>
        <span className="lp-hero__badge">Pomodoro + Review = Pomovue</span>
        <h1 className="lp-hero__title">
          毎週、少しずつ、
          <br className="lp-br" />
          <span className="lp-hero__title-accent">時間の使い方がうまくなる。</span>
        </h1>
        <p className="lp-hero__subtitle">
          {description}
          <br className="lp-br" />
          時間の質を高めるタイムトラッキングアプリ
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
