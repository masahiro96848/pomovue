/**
 * パワーユーザー — 3ヶ月使い込んだヘビーユーザー
 *
 * 検証ポイント:
 * - インサイトページの各チャート（ヒートマップ、集中度推移、ゴール別比率）
 * - 週次レビューの一覧・詳細表示
 * - カンバンボードに todo / done が混在
 * - ゴール一覧に複数ゴール（active / completed）
 * - ストリークバッジの表示
 */

import { randomUUID } from "crypto";

import { prisma } from "../client";
import { jst, jstDate, pick, rand } from "../helpers";

import type {
  FocusLevel,
  GoalDef,
  MilestoneDef,
  PersonaDef,
  TaskDef,
  TimeEntryDef,
  WeeklyReviewDef,
} from "../types";

// ---------- ペルソナ定義 ----------

export const POWER_USER: PersonaDef = {
  email: "test001@sample.com",
  password: "password",
  name: "テストユーザー",
  label: "パワーユーザー",
};

// ---------- ゴール ----------

const GOALS: GoalDef[] = [
  { name: "仕事", description: "業務関連のタスク", color: "#3B82F6", status: "active" },
  { name: "個人開発", description: "個人プロジェクト・学習", color: "#10B981", status: "active" },
  { name: "学習", description: "技術書・オンラインコース", color: "#8B5CF6", status: "active" },
  {
    name: "健康・運動",
    description: "健康維持のための活動",
    color: "#F59E0B",
    status: "active",
  },
];

// ---------- マイルストーン ----------

const MILESTONES: MilestoneDef[] = [
  {
    goalName: "仕事",
    title: "Q2 目標達成",
    startDate: new Date("2026-04-01"),
    endDate: new Date("2026-06-30"),
  },
  {
    goalName: "個人開発",
    title: "MVP リリース",
    startDate: new Date("2026-03-01"),
    endDate: new Date("2026-05-31"),
  },
];

// ---------- タスク ----------

const TASKS: TaskDef[] = [
  // 仕事（完了多め → インサイト表示用）
  { goalName: "仕事", title: "週次レポート作成", status: "done", priority: "high" },
  { goalName: "仕事", title: "API 設計レビュー", status: "todo", priority: "high" },
  { goalName: "仕事", title: "ドキュメント更新", status: "todo" },
  { goalName: "仕事", title: "チームミーティング資料準備", status: "done" },
  { goalName: "仕事", title: "コードレビュー対応", status: "done", priority: "high" },
  { goalName: "仕事", title: "バグ修正 #123", status: "done", priority: "high" },

  // 個人開発
  { goalName: "個人開発", title: "Prisma スキーマ設計", status: "done", priority: "high" },
  { goalName: "個人開発", title: "認証フロー実装", status: "done", priority: "high" },
  { goalName: "個人開発", title: "ダッシュボード UI 作成", status: "todo" },
  { goalName: "個人開発", title: "テスト環境構築", status: "done" },
  { goalName: "個人開発", title: "CI/CD パイプライン設定", status: "todo" },

  // 学習
  { goalName: "学習", title: "TypeScript 本 読了", status: "done" },
  { goalName: "学習", title: "React パフォーマンス最適化", status: "todo" },
  { goalName: "学習", title: "Next.js App Router 学習", status: "done", priority: "high" },

  // 健康
  { goalName: "健康・運動", title: "ランニング 5km", status: "done" },
  { goalName: "健康・運動", title: "ストレッチ", status: "done" },
];

// ---------- TimeEntry 生成 ----------

/** 3ヶ月分のポモドーロ記録を生成（傾向付き） */
function generateTimeEntries(goalTaskMap: Map<string, { id: string }[]>): TimeEntryDef[] {
  const entries: TimeEntryDef[] = [];
  const startDate = new Date("2026-01-26");
  const endDate = new Date("2026-04-25");

  const morningHours = [9, 10, 11];
  const afternoonHours = [13, 14, 15, 16];
  const eveningHours = [20, 21, 22];

  for (let d = new Date(startDate); d < endDate; d.setDate(d.getDate() + 1)) {
    const dow = d.getDay();
    const month = d.getMonth() + 1;
    const date = d.getDate();
    const year = d.getFullYear();

    // 日曜は 70% 休み
    if (dow === 0 && Math.random() < 0.7) continue;

    // 1日のポモドーロ数（月が進むにつれ増加 = 成長傾向）
    const base = dow === 0 ? rand(1, 3) : dow === 6 ? rand(2, 5) : rand(3, 7);
    const monthBoost = month >= 4 ? 1 : month >= 3 ? 0 : -1;
    const dailyCount = Math.max(1, base + monthBoost);

    for (let i = 0; i < dailyCount; i++) {
      const { hour, goalName, focusLevel } = pickSlot(
        dow,
        i,
        dailyCount,
        morningHours,
        afternoonHours,
        eveningHours,
      );

      const tasks = goalTaskMap.get(goalName);
      if (!tasks?.length) continue;
      const task = pick(tasks);

      const minute = pick([0, 5, 10, 15, 30] as const);
      // 同一タスク・同一時刻の衝突を回避するためインデックスで秒をずらす
      const startedAt = new Date(jst(year, month, date, hour, minute).getTime() + i * 1000);

      // 約 5% の確率で中断
      const isInterrupted = Math.random() < 0.05;
      const duration = isInterrupted ? rand(5, 20) : 25;
      const endedAt = new Date(startedAt.getTime() + duration * 60 * 1000);

      entries.push({
        taskId: task.id,
        startedAt,
        endedAt,
        durationMinutes: duration,
        focusLevel: isInterrupted ? "low" : focusLevel,
        sessionType: "pomodoro",
        completed: !isInterrupted,
        interruptionReason: isInterrupted
          ? pick(["external", "self", "meeting", "other"] as const)
          : null,
      });
    }
  }

  return entries;
}

/** 時間帯・ゴール・集中度を曜日と順番から決定 */
function pickSlot(
  dow: number,
  index: number,
  dailyCount: number,
  morningHours: number[],
  afternoonHours: number[],
  eveningHours: number[],
): { hour: number; goalName: string; focusLevel: FocusLevel } {
  const isWeekend = dow === 0 || dow === 6;

  let hour: number;
  let goalName: string;

  if (isWeekend) {
    hour = pick([...morningHours, ...afternoonHours, ...eveningHours]);
    goalName = Math.random() < 0.6 ? "個人開発" : Math.random() < 0.7 ? "学習" : "健康・運動";
  } else if (index < 2) {
    hour = pick(morningHours);
    goalName = "仕事";
  } else if (index < dailyCount - 1) {
    hour = pick(afternoonHours);
    goalName = Math.random() < 0.7 ? "仕事" : "学習";
  } else {
    hour = pick(eveningHours);
    goalName = Math.random() < 0.8 ? "個人開発" : "学習";
  }

  const r = Math.random();
  let focusLevel: FocusLevel;
  if (morningHours.includes(hour)) {
    focusLevel = r < 0.7 ? "high" : r < 0.95 ? "medium" : "low";
  } else if (afternoonHours.includes(hour)) {
    const penalty = dow === 2 ? 0.15 : 0;
    focusLevel = r < 0.3 - penalty ? "high" : r < 0.8 ? "medium" : "low";
  } else {
    focusLevel = r < 0.5 ? "high" : r < 0.9 ? "medium" : "low";
  }

  return { hour, goalName, focusLevel };
}

// ---------- WeeklyReview 生成 ----------

const ACHIEVEMENTS = [
  "朝の時間帯に集中して3日連続でポモドーロを達成できた。",
  "新しい技術のキャッチアップが進んだ。収穫が大きい。",
  "コードレビューでよいフィードバックをもらえた。",
  "運動を習慣化できている。体調も良好。",
  "個人開発のモチベーションが高い週だった。",
  null,
  "チームとの連携がスムーズだった。ドキュメント整備の効果を実感。",
  "MVP に向けて順調に進捗。",
];

const IMPROVEMENTS = [
  "タスクの見積もりが甘かった。次週は細かく分割する。",
  "会議が多くて集中時間が確保しづらかった。",
  null,
  "学習系のタスクが滞りがち。優先度を見直す。",
  "疲れが溜まっている。休息日を意識的に作る。",
  null,
];

const NEXT_ACTIONS = [
  "朝の集中タイムを4日以上確保する。",
  "タスクを30分単位に分割してから取り組む。",
  "ブロック時間を設定して集中時間を確保する。",
  null,
  "来週はテストを書く。",
  "休息日を週1回は確保する。",
];

function generateWeeklyReviews(): WeeklyReviewDef[] {
  const reviews: WeeklyReviewDef[] = [];

  const start = new Date("2026-01-26");
  const end = new Date("2026-05-04");

  let weekIndex = 0;
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 7)) {
    reviews.push({
      weekStartDate: jstDate(d.getFullYear(), d.getMonth() + 1, d.getDate()),
      completedTaskCount: rand(2, 8),
      achievement: ACHIEVEMENTS[weekIndex % ACHIEVEMENTS.length] ?? null,
      improvement: IMPROVEMENTS[weekIndex % IMPROVEMENTS.length] ?? null,
      nextAction: NEXT_ACTIONS[weekIndex % NEXT_ACTIONS.length] ?? null,
    });
    weekIndex++;
  }

  return reviews;
}

// ---------- メイン ----------

export async function seedPowerUser(userId: string): Promise<void> {
  const label = POWER_USER.label;

  // ゴール
  const goalMap = new Map<string, string>();
  for (const def of GOALS) {
    const goal = await prisma.goal.create({
      data: { id: randomUUID(), userId, ...def },
    });
    goalMap.set(def.name, goal.id);
  }
  console.warn(`   [${label}] Goal: ${GOALS.length} 件作成`);

  // マイルストーン
  const milestoneMap = new Map<string, string>();
  for (const def of MILESTONES) {
    const goalId = goalMap.get(def.goalName)!;
    const ms = await prisma.milestone.create({
      data: {
        id: randomUUID(),
        userId,
        goalId,
        title: def.title,
        status: "open",
        startDate: def.startDate,
        endDate: def.endDate,
      },
    });
    milestoneMap.set(def.goalName, ms.id);
  }
  console.warn(`   [${label}] Milestone: ${MILESTONES.length} 件作成`);

  // タスク
  const goalTaskMap = new Map<string, { id: string }[]>();
  for (const def of TASKS) {
    const goalId = goalMap.get(def.goalName)!;
    const task = await prisma.task.create({
      data: {
        id: randomUUID(),
        userId,
        goalId,
        milestoneId: milestoneMap.get(def.goalName) ?? null,
        title: def.title,
        status: def.status,
        priority: def.priority ?? null,
        completedAt: def.status === "done" ? new Date("2026-04-15") : null,
      },
    });

    const list = goalTaskMap.get(def.goalName) ?? [];
    list.push({ id: task.id });
    goalTaskMap.set(def.goalName, list);
  }
  console.warn(`   [${label}] Task: ${TASKS.length} 件作成`);

  // TimeEntry
  const entries = generateTimeEntries(goalTaskMap);
  for (const entry of entries) {
    await prisma.timeEntry.create({
      data: { id: randomUUID(), userId, ...entry },
    });
  }
  console.warn(`   [${label}] TimeEntry: ${entries.length} 件作成`);

  // WeeklyReview
  const reviews = generateWeeklyReviews();
  for (const review of reviews) {
    await prisma.weeklyReview.create({
      data: { id: randomUUID(), userId, ...review },
    });
  }
  console.warn(`   [${label}] WeeklyReview: ${reviews.length} 件作成`);
}
