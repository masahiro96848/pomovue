/**
 * パワーユーザー — 1ヶ月以上使い込んだヘビーユーザー
 *
 * 検証ポイント:
 * - 週次レビューの全セクション表示（サマリー、曜日別、ゴール別、集中度、中断統計）
 * - 来週の目標（nextActions JSON）の表示
 * - ひとことメモ（memo）の表示
 * - インサイトページの各チャート
 * - カンバンボードに todo / done が混在
 * - ゴール一覧に複数ゴール（active / completed）
 */

import { randomUUID } from "crypto";

import { prisma } from "../client";
import { buildScheduledFields, jst, jstDate, pick, rand, weeksAgoSunday } from "../helpers";

import type {
  FocusLevel,
  GoalDef,
  PersonaDef,
  ScheduledTaskDef,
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

// ---------- カレンダー配置タスク ----------
//
// 今日 / 明日 / 明後日 にスケジュール済みのタスク。
// 各タスクは scheduledDate + scheduledStartTime + scheduledEndTime +
// estimatedPomodoros を持つ。dayOffset は seed 実行日基準。

const SCHEDULED_TASKS: ScheduledTaskDef[] = [
  // ----- 今日 -----
  {
    goalName: "仕事",
    title: "週次レポート作成",
    status: "done",
    priority: "high",
    schedule: { dayOffset: 0, startHour: 9, durationMinutes: 90 },
  },
  {
    goalName: "個人開発",
    title: "Prisma スキーマ設計",
    status: "todo",
    schedule: { dayOffset: 0, startHour: 11, durationMinutes: 60 },
  },
  {
    goalName: "健康・運動",
    title: "ストレッチ",
    status: "done",
    schedule: { dayOffset: 0, startHour: 14, durationMinutes: 30 },
  },
  {
    goalName: "学習",
    title: "TypeScript 本 読了",
    status: "todo",
    schedule: { dayOffset: 0, startHour: 15, durationMinutes: 60 },
  },
  {
    goalName: "個人開発",
    title: "認証フロー実装",
    status: "todo",
    priority: "high",
    schedule: { dayOffset: 0, startHour: 16, startMin: 30, durationMinutes: 60 },
  },
  {
    goalName: "学習",
    title: "Next.js App Router 学習",
    status: "todo",
    schedule: { dayOffset: 0, startHour: 20, durationMinutes: 90 },
  },

  // ----- 明日 -----
  {
    goalName: "仕事",
    title: "API 設計レビュー",
    status: "todo",
    priority: "high",
    schedule: { dayOffset: 1, startHour: 10, durationMinutes: 60 },
  },
  {
    goalName: "個人開発",
    title: "ダッシュボード UI 作成",
    status: "todo",
    schedule: { dayOffset: 1, startHour: 14, durationMinutes: 90 },
  },

  // ----- 明後日 -----
  {
    goalName: "学習",
    title: "React パフォーマンス最適化",
    status: "todo",
    schedule: { dayOffset: 2, startHour: 9, durationMinutes: 60 },
  },
];

// ---------- Inbox タスク（スケジュール無し） ----------

const INBOX_TASKS: TaskDef[] = [
  { goalName: "仕事", title: "ドキュメント更新", status: "todo" },
  { goalName: "仕事", title: "チームミーティング資料準備", status: "done" },
  { goalName: "仕事", title: "コードレビュー対応", status: "done", priority: "high" },
  { goalName: "仕事", title: "バグ修正 #123", status: "done", priority: "high" },
  { goalName: "個人開発", title: "テスト環境構築", status: "done" },
  { goalName: "個人開発", title: "CI/CD パイプライン設定", status: "todo" },
  { goalName: "健康・運動", title: "ランニング 5km", status: "done" },
  { goalName: "健康・運動", title: "ジム（筋トレ）", status: "todo" },
];

// ---------- TimeEntry 生成 ----------

/**
 * 各曜日のポモドーロ配分テンプレート（日〜土）
 * 全曜日にデータが入るようにする
 */
const DAILY_POMO_RANGE: Record<number, { min: number; max: number }> = {
  0: { min: 2, max: 4 }, // 日曜: 少なめだが必ず入る
  1: { min: 4, max: 7 }, // 月曜
  2: { min: 4, max: 7 }, // 火曜
  3: { min: 3, max: 6 }, // 水曜: 会議多めで少し少ない
  4: { min: 4, max: 7 }, // 木曜
  5: { min: 3, max: 6 }, // 金曜
  6: { min: 3, max: 5 }, // 土曜
};

/**
 * 曜日×時間帯ごとのゴール配分
 * 全ゴールが各週に含まれるようにする
 */
function pickGoalForSlot(dow: number, slotIndex: number, dailyCount: number): string {
  const isWeekend = dow === 0 || dow === 6;

  if (isWeekend) {
    // 週末: 個人開発 > 学習 > 健康
    if (slotIndex === 0) return "健康・運動";
    if (slotIndex < dailyCount / 2) return "個人開発";
    return Math.random() < 0.6 ? "学習" : "個人開発";
  }

  // 平日: 仕事多め + 必ず他ゴールも混ぜる
  if (slotIndex < 2) return "仕事";
  if (slotIndex === dailyCount - 1) return pick(["個人開発", "学習", "健康・運動"]);
  return Math.random() < 0.6 ? "仕事" : pick(["個人開発", "学習"]);
}

/** 時間帯別の集中度（バランスよく3段階を分布させる） */
function pickFocusLevel(hour: number): FocusLevel {
  const r = Math.random();
  if (hour >= 9 && hour <= 11) {
    // 午前: high 多め
    return r < 0.55 ? "high" : r < 0.85 ? "medium" : "low";
  }
  if (hour >= 13 && hour <= 16) {
    // 午後: medium 多め
    return r < 0.25 ? "high" : r < 0.7 ? "medium" : "low";
  }
  // 夜: バランス型
  return r < 0.4 ? "high" : r < 0.75 ? "medium" : "low";
}

/**
 * 動的日付でポモドーロ記録を生成（seed 実行日基準で過去5週分）
 *
 * 各セクションに十分なデータが入るよう設計:
 * - 曜日別: 全7曜日にデータ（日曜も必ず含む）
 * - ゴール別: 全4ゴールが各週に含まれる
 * - 集中度: high/medium/low がバランスよく分布
 * - 中断統計: 週あたり3〜5件の中断（理由も分散）
 */
function generateTimeEntries(goalTaskMap: Map<string, { id: string }[]>): TimeEntryDef[] {
  const entries: TimeEntryDef[] = [];

  const startDate = weeksAgoSunday(5);
  const endDate = weeksAgoSunday(0);

  const morningHours = [9, 10, 11];
  const afternoonHours = [13, 14, 15, 16];
  const eveningHours = [20, 21, 22];

  // 中断をカウントして週あたりの中断数を制御
  let weekInterruptCount = 0;

  for (let d = new Date(startDate); d < endDate; d.setDate(d.getDate() + 1)) {
    const dow = d.getDay();
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const date = d.getDate();

    // 週の切り替わり検出（日曜始まり）
    if (dow === 0) {
      weekInterruptCount = 0;
    }

    // 成長傾向: 古い週ほど少なく、最近の週ほど多い
    const weekOffset = Math.floor((endDate.getTime() - d.getTime()) / (7 * 24 * 60 * 60 * 1000));
    const growthBoost = Math.max(0, 4 - weekOffset);
    const range = DAILY_POMO_RANGE[dow]!;
    const dailyCount = Math.max(
      range.min,
      rand(range.min, range.max) + Math.floor(growthBoost / 2),
    );

    for (let i = 0; i < dailyCount; i++) {
      const goalName = pickGoalForSlot(dow, i, dailyCount);

      const tasks = goalTaskMap.get(goalName);
      if (!tasks?.length) continue;
      const task = pick(tasks);

      // 時間帯を割り当て
      let hour: number;
      if (i < Math.ceil(dailyCount / 3)) {
        hour = pick(morningHours);
      } else if (i < Math.ceil((dailyCount * 2) / 3)) {
        hour = pick(afternoonHours);
      } else {
        hour = pick(eveningHours);
      }

      const focusLevel = pickFocusLevel(hour);
      const minute = pick([0, 5, 10, 15, 30] as const);
      const startedAt = new Date(jst(year, month, date, hour, minute).getTime() + i * 1000);

      // 中断: 週あたり 3〜5件を目標（15% の確率、上限5件/週）
      const isInterrupted = weekInterruptCount < 5 && Math.random() < 0.15;
      if (isInterrupted) weekInterruptCount++;

      const duration = isInterrupted ? rand(5, 20) : 25;
      const endedAt = new Date(startedAt.getTime() + duration * 60 * 1000);

      // 中断理由をバランスよく分散
      let interruptionReason: "external" | "self" | "meeting" | "other" | null = null;
      if (isInterrupted) {
        const reasons = ["external", "self", "meeting", "other"] as const;
        interruptionReason = reasons[weekInterruptCount % reasons.length]!;
      }

      entries.push({
        taskId: task.id,
        startedAt,
        endedAt,
        durationMinutes: duration,
        focusLevel: isInterrupted ? "low" : focusLevel,
        sessionType: "pomodoro",
        completed: !isInterrupted,
        interruptionReason,
      });
    }
  }

  return entries;
}

// ---------- WeeklyReview 生成（動的日付） ----------

const MEMOS = [
  "体調管理をもっと意識する。睡眠時間を確保したい。",
  "今週は全体的に集中できた。この調子を維持したい。",
  "週末の学習時間が効果的だった。継続する。",
  "朝活が定着してきた。起床時間を固定するのがポイント。",
  null,
];

/**
 * nextAction に保存する JSON 配列のテンプレート
 * goalId は後で実際のゴールIDに差し替える
 */
type NextActionTemplate = {
  text: string;
  goalNameHint: string | null;
  targetValue: number | null;
  targetUnit: "pomo" | "hours" | null;
  direction: "min" | null;
  adopted: boolean;
  source: "auto" | "manual";
};

const NEXT_ACTIONS_TEMPLATES: NextActionTemplate[][] = [
  // Week 1: 仕事 + 個人開発（採用2件）
  [
    {
      text: "仕事に週8 pomo使う",
      goalNameHint: "仕事",
      targetValue: 8,
      targetUnit: "pomo",
      direction: "min",
      adopted: true,
      source: "auto",
    },
    {
      text: "個人開発に週4 pomo使う",
      goalNameHint: "個人開発",
      targetValue: 4,
      targetUnit: "pomo",
      direction: "min",
      adopted: true,
      source: "auto",
    },
    {
      text: "学習に時間を使う",
      goalNameHint: "学習",
      targetValue: 2,
      targetUnit: "pomo",
      direction: "min",
      adopted: false,
      source: "auto",
    },
  ],
  // Week 2: 学習 + 健康（採用1件 + 手動1件）
  [
    {
      text: "学習に週3 pomo使う",
      goalNameHint: "学習",
      targetValue: 3,
      targetUnit: "pomo",
      direction: "min",
      adopted: true,
      source: "auto",
    },
    {
      text: "毎朝ストレッチを5分やる",
      goalNameHint: null,
      targetValue: null,
      targetUnit: null,
      direction: null,
      adopted: true,
      source: "manual",
    },
  ],
  // Week 3: 全ゴール（採用2件 + スキップ1件）
  [
    {
      text: "仕事に週10 pomo使う",
      goalNameHint: "仕事",
      targetValue: 10,
      targetUnit: "pomo",
      direction: "min",
      adopted: true,
      source: "auto",
    },
    {
      text: "健康・運動に週2 pomo使う",
      goalNameHint: "健康・運動",
      targetValue: 2,
      targetUnit: "pomo",
      direction: "min",
      adopted: true,
      source: "auto",
    },
    {
      text: "個人開発のペースを週5に上げる",
      goalNameHint: "個人開発",
      targetValue: 5,
      targetUnit: "pomo",
      direction: "min",
      adopted: false,
      source: "auto",
    },
  ],
  // Week 4: 個人開発 + 手動（時間単位も含む）
  [
    {
      text: "個人開発に週3時間使う",
      goalNameHint: "個人開発",
      targetValue: 3,
      targetUnit: "hours",
      direction: "min",
      adopted: true,
      source: "auto",
    },
    {
      text: "技術ブログを1本書く",
      goalNameHint: null,
      targetValue: null,
      targetUnit: null,
      direction: null,
      adopted: true,
      source: "manual",
    },
    {
      text: "学習に週2 pomo使う（再チャレンジ）",
      goalNameHint: "学習",
      targetValue: 2,
      targetUnit: "pomo",
      direction: "min",
      adopted: true,
      source: "auto",
    },
  ],
  // Week 5: シンプル（採用1件のみ）
  [
    {
      text: "仕事に週6 pomo使う",
      goalNameHint: "仕事",
      targetValue: 6,
      targetUnit: "pomo",
      direction: "min",
      adopted: true,
      source: "auto",
    },
  ],
];

/**
 * 動的日付で WeeklyReview を生成（seed 実行日基準で過去5週分）
 * 全週に nextActions JSON + memo が入る
 */
function generateWeeklyReviews(goalMap: Map<string, string>): WeeklyReviewDef[] {
  const reviews: WeeklyReviewDef[] = [];

  for (let w = 5; w >= 1; w--) {
    const weekStart = weeksAgoSunday(w);
    const weekIndex = 5 - w;

    // テンプレートから nextActions JSON を生成（goalId を実際のIDに差し替え）
    const template = NEXT_ACTIONS_TEMPLATES[weekIndex % NEXT_ACTIONS_TEMPLATES.length]!;
    const actions = template.map((a) => ({
      text: a.text,
      goalId: a.goalNameHint ? (goalMap.get(a.goalNameHint) ?? null) : null,
      targetValue: a.targetValue,
      targetUnit: a.targetUnit,
      direction: a.direction,
      adopted: a.adopted,
      source: a.source,
    }));

    reviews.push({
      weekStartDate: jstDate(
        weekStart.getUTCFullYear(),
        weekStart.getUTCMonth() + 1,
        weekStart.getUTCDate(),
      ),
      completedTaskCount: rand(3, 10),
      nextAction: JSON.stringify(actions),
      memo: MEMOS[weekIndex % MEMOS.length] ?? null,
    });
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

  // タスク
  const goalTaskMap = new Map<string, { id: string }[]>();

  // --- スケジュール済みタスク（カレンダー配置） ---
  for (const def of SCHEDULED_TASKS) {
    const goalId = goalMap.get(def.goalName)!;
    const scheduled = buildScheduledFields(def.schedule);
    const task = await prisma.task.create({
      data: {
        id: randomUUID(),
        userId,
        goalId,
        title: def.title,
        status: def.status,
        priority: def.priority ?? null,
        completedAt: def.status === "done" ? scheduled.scheduledEndTime : null,
        scheduledDate: scheduled.scheduledDate,
        scheduledStartTime: scheduled.scheduledStartTime,
        scheduledEndTime: scheduled.scheduledEndTime,
        estimatedPomodoros: scheduled.estimatedPomodoros,
      },
    });
    const list = goalTaskMap.get(def.goalName) ?? [];
    list.push({ id: task.id });
    goalTaskMap.set(def.goalName, list);
  }

  // --- Inbox タスク（スケジュール無し） ---
  for (const def of INBOX_TASKS) {
    const goalId = goalMap.get(def.goalName)!;
    const task = await prisma.task.create({
      data: {
        id: randomUUID(),
        userId,
        goalId,
        title: def.title,
        status: def.status,
        priority: def.priority ?? null,
        completedAt: def.status === "done" ? new Date() : null,
      },
    });
    const list = goalTaskMap.get(def.goalName) ?? [];
    list.push({ id: task.id });
    goalTaskMap.set(def.goalName, list);
  }

  const totalTasks = SCHEDULED_TASKS.length + INBOX_TASKS.length;
  console.warn(
    `   [${label}] Task: ${totalTasks} 件作成（スケジュール ${SCHEDULED_TASKS.length} / Inbox ${INBOX_TASKS.length}）`,
  );

  // TimeEntry
  const entries = generateTimeEntries(goalTaskMap);
  for (const entry of entries) {
    await prisma.timeEntry.create({
      data: { id: randomUUID(), userId, ...entry },
    });
  }
  console.warn(`   [${label}] TimeEntry: ${entries.length} 件作成`);

  // WeeklyReview
  const reviews = generateWeeklyReviews(goalMap);
  for (const review of reviews) {
    await prisma.weeklyReview.create({
      data: { id: randomUUID(), userId, ...review },
    });
  }
  console.warn(`   [${label}] WeeklyReview: ${reviews.length} 件作成`);
}
