import "dotenv/config";
import { randomUUID } from "crypto";

import { PrismaPg } from "@prisma/adapter-pg";
import { createClient } from "@supabase/supabase-js";

import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

const SEED_EMAIL = "test001@sample.com";
const SEED_PASSWORD = "testpass1234";

// ---------- ヘルパー ----------

/** 指定日の JST 00:00 を返す */
function jstDate(y: number, m: number, d: number): Date {
  return new Date(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T00:00:00+09:00`);
}

/** 指定日時の JST を返す */
function jst(y: number, m: number, d: number, h: number, min = 0): Date {
  return new Date(
    `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}:00+09:00`,
  );
}

/** min〜max のランダム整数 */
function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** 配列からランダムに1つ選ぶ */
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

// ---------- メイン ----------

async function cleanup(userId: string) {
  // 指定ユーザーのデータのみ削除
  await prisma.timeEntry.deleteMany({ where: { userId } });
  await prisma.weeklyReview.deleteMany({ where: { userId } });
  await prisma.task.deleteMany({ where: { userId } });
  await prisma.milestone.deleteMany({ where: { goal: { userId } } });
  await prisma.goal.deleteMany({ where: { userId } });
}

/** Supabase Auth にユーザーを作成（既存なら取得） */
async function ensureAuthUser(): Promise<string> {
  // 既存ユーザーを検索
  const { data: existing } = await supabaseAdmin.auth.admin.listUsers();
  const found = existing?.users.find((u) => u.email === SEED_EMAIL);
  if (found) {
    console.warn(`   ✓ Auth ユーザー既存: ${found.id}`);
    return found.id;
  }

  // 新規作成
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: SEED_EMAIL,
    password: SEED_PASSWORD,
    email_confirm: true,
  });
  if (error) throw new Error(`Auth ユーザー作成失敗: ${error.message}`);
  console.warn(`   ✓ Auth ユーザー作成: ${data.user.id}`);
  return data.user.id;
}

async function main() {
  console.warn(`🌱 Seeding database for ${SEED_EMAIL}...`);
  console.warn(`   パスワード: ${SEED_PASSWORD}`);

  // 1. Supabase Auth にユーザーを確保
  const authUserId = await ensureAuthUser();

  // 2. users テーブルを確認（Auth トリガーで自動作成されるが、念のため）
  let user = await prisma.user.findUnique({ where: { id: authUserId } });
  if (!user) {
    // トリガーが動いていない場合は手動作成
    user = await prisma.user.upsert({
      where: { email: SEED_EMAIL },
      update: { id: authUserId },
      create: {
        id: authUserId,
        email: SEED_EMAIL,
        name: "テストユーザー",
        timezone: "Asia/Tokyo",
      },
    });
  }

  await cleanup(user.id);

  // ========== ゴール ==========
  const goalWork = await prisma.goal.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      name: "仕事",
      description: "業務関連のタスク",
      color: "#3B82F6",
      status: "active",
    },
  });

  const goalDev = await prisma.goal.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      name: "個人開発",
      description: "個人プロジェクト・学習",
      color: "#10B981",
      status: "active",
    },
  });

  const goalStudy = await prisma.goal.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      name: "学習",
      description: "技術書・オンラインコース",
      color: "#8B5CF6",
      status: "active",
    },
  });

  const goalHealth = await prisma.goal.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      name: "健康・運動",
      description: "健康維持のための活動",
      color: "#F59E0B",
      status: "active",
    },
  });

  // ========== マイルストーン ==========
  await prisma.milestone.create({
    data: {
      id: randomUUID(),
      goalId: goalWork.id,
      title: "Q2 目標達成",
      status: "open",
      startDate: new Date("2026-04-01"),
      endDate: new Date("2026-06-30"),
    },
  });

  const milestoneMvp = await prisma.milestone.create({
    data: {
      id: randomUUID(),
      goalId: goalDev.id,
      title: "MVP リリース",
      status: "open",
      startDate: new Date("2026-03-01"),
      endDate: new Date("2026-05-31"),
    },
  });

  // ========== タスク ==========
  const tasks: { id: string; goalId: string; title: string }[] = [];

  const taskDefs = [
    // 仕事
    { goalId: goalWork.id, title: "週次レポート作成", status: "done" as const, priority: "high" as const },
    { goalId: goalWork.id, title: "API 設計レビュー", status: "in_progress" as const, priority: "high" as const },
    { goalId: goalWork.id, title: "ドキュメント更新", status: "todo" as const, priority: "medium" as const },
    { goalId: goalWork.id, title: "チームミーティング資料準備", status: "done" as const, priority: "medium" as const },
    { goalId: goalWork.id, title: "コードレビュー対応", status: "done" as const, priority: "high" as const },
    { goalId: goalWork.id, title: "バグ修正 #123", status: "done" as const, priority: "high" as const },
    // 個人開発
    { goalId: goalDev.id, title: "Prisma スキーマ設計", status: "done" as const, priority: "high" as const },
    { goalId: goalDev.id, title: "認証フロー実装", status: "done" as const, priority: "high" as const },
    { goalId: goalDev.id, title: "ダッシュボード UI 作成", status: "in_progress" as const, priority: "medium" as const },
    { goalId: goalDev.id, title: "テスト環境構築", status: "done" as const, priority: "medium" as const },
    { goalId: goalDev.id, title: "CI/CD パイプライン設定", status: "todo" as const, priority: "low" as const },
    // 学習
    { goalId: goalStudy.id, title: "TypeScript 本 読了", status: "done" as const, priority: "medium" as const },
    { goalId: goalStudy.id, title: "React パフォーマンス最適化", status: "in_progress" as const, priority: "medium" as const },
    { goalId: goalStudy.id, title: "Next.js App Router 学習", status: "done" as const, priority: "high" as const },
    // 健康
    { goalId: goalHealth.id, title: "ランニング 5km", status: "done" as const, priority: "medium" as const },
    { goalId: goalHealth.id, title: "ストレッチ", status: "done" as const, priority: "low" as const },
  ];

  for (const def of taskDefs) {
    const task = await prisma.task.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        goalId: def.goalId,
        milestoneId: def.goalId === goalDev.id ? milestoneMvp.id : null,
        title: def.title,
        status: def.status,
        priority: def.priority,
        completedAt: def.status === "done" ? new Date("2026-04-15") : null,
      },
    });
    tasks.push({ id: task.id, goalId: def.goalId, title: def.title });
  }

  // ========== TimeEntry（過去 3 ヶ月分） ==========
  // 2026-01-26（月）〜 2026-04-25（金）の約 13 週分
  // インサイトページが映えるよう、曜日・時間帯・ゴールに傾向を持たせる

  const goalTasks = {
    work: tasks.filter((t) => t.goalId === goalWork.id),
    dev: tasks.filter((t) => t.goalId === goalDev.id),
    study: tasks.filter((t) => t.goalId === goalStudy.id),
    health: tasks.filter((t) => t.goalId === goalHealth.id),
  };

  type EntryInput = {
    taskId: string;
    goalId: string;
    startedAt: Date;
    endedAt: Date;
    durationMinutes: number;
    focusLevel: "high" | "medium" | "low";
    sessionType: "pomodoro" | "manual";
    completed: boolean;
    interruptionReason: "external" | "self" | "meeting" | "other" | null;
  };

  const entries: EntryInput[] = [];

  // 日付範囲: 2026-01-26 〜 2026-04-24
  const startDate = new Date("2026-01-26");
  const endDate = new Date("2026-04-25");

  for (let d = new Date(startDate); d < endDate; d.setDate(d.getDate() + 1)) {
    const dayOfWeek = d.getDay(); // 0=日, 1=月, ...
    const month = d.getMonth() + 1;
    const date = d.getDate();
    const year = d.getFullYear();

    // 日曜は休み（たまにやる）
    if (dayOfWeek === 0 && Math.random() < 0.7) continue;

    // 土曜は個人開発のみ
    const isSaturday = dayOfWeek === 6;

    // 1日のポモドーロ数（平日 3〜7、土曜 2〜5、日曜 1〜3）
    let dailyCount: number;
    if (dayOfWeek === 0) dailyCount = rand(1, 3);
    else if (isSaturday) dailyCount = rand(2, 5);
    else dailyCount = rand(3, 7);

    // 月が進むにつれてポモドーロ数が増える（成長傾向）
    const monthBoost = month >= 4 ? 1 : month >= 3 ? 0 : -1;
    dailyCount = Math.max(1, dailyCount + monthBoost);

    // 時間帯の候補（平日は仕事中心、夜に個人開発）
    const morningHours = [9, 10, 11]; // 朝（高集中しやすい）
    const afternoonHours = [13, 14, 15, 16]; // 午後
    const eveningHours = [20, 21, 22]; // 夜

    for (let i = 0; i < dailyCount; i++) {
      let hour: number;
      let goalKey: keyof typeof goalTasks;
      let focusLevel: "high" | "medium" | "low";

      if (isSaturday || dayOfWeek === 0) {
        // 週末: 個人開発・学習中心
        hour = pick([...morningHours, ...afternoonHours, ...eveningHours]);
        goalKey = Math.random() < 0.6 ? "dev" : Math.random() < 0.7 ? "study" : "health";
      } else if (i < 2) {
        // 平日の最初の2ポモドーロは朝 → 仕事
        hour = pick(morningHours);
        goalKey = "work";
      } else if (i < dailyCount - 1) {
        // 平日の中盤は午後 → 仕事 or 学習
        hour = pick(afternoonHours);
        goalKey = Math.random() < 0.7 ? "work" : "study";
      } else {
        // 平日の最後は夜 → 個人開発
        hour = pick(eveningHours);
        goalKey = Math.random() < 0.8 ? "dev" : "study";
      }

      // 集中度: 朝は高集中、午後はまちまち、夜は中〜高
      if (morningHours.includes(hour)) {
        // 朝: 70% high, 25% medium, 5% low
        const r = Math.random();
        focusLevel = r < 0.7 ? "high" : r < 0.95 ? "medium" : "low";
      } else if (afternoonHours.includes(hour)) {
        // 午後: 30% high, 50% medium, 20% low（火曜午後は特に集中しにくい）
        const penaltyTuesday = dayOfWeek === 2 ? 0.15 : 0;
        const r = Math.random();
        focusLevel = r < 0.3 - penaltyTuesday ? "high" : r < 0.8 ? "medium" : "low";
      } else {
        // 夜: 50% high, 40% medium, 10% low
        const r = Math.random();
        focusLevel = r < 0.5 ? "high" : r < 0.9 ? "medium" : "low";
      }

      const minute = pick([0, 5, 10, 15, 30]);
      const task = pick(goalTasks[goalKey]);
      if (!task) continue;

      const startedAt = jst(year, month, date, hour, minute);
      const durationMinutes = 25;
      const endedAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

      // 約5%の確率で中断記録にする
      const isInterrupted = Math.random() < 0.05;
      const actualDuration = isInterrupted ? rand(5, 20) : durationMinutes;
      const actualEndedAt = isInterrupted
        ? new Date(startedAt.getTime() + actualDuration * 60 * 1000)
        : endedAt;
      const interruptionReasons = ["external", "self", "meeting", "other"] as const;

      entries.push({
        taskId: task.id,
        goalId: task.goalId,
        startedAt,
        endedAt: actualEndedAt,
        durationMinutes: actualDuration,
        focusLevel: isInterrupted ? "low" : focusLevel,
        sessionType: "pomodoro",
        completed: !isInterrupted,
        interruptionReason: isInterrupted ? pick([...interruptionReasons]) : null,
      });
    }
  }

  // バッチで作成
  for (const entry of entries) {
    await prisma.timeEntry.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        ...entry,
      },
    });
  }

  console.warn(`   📊 TimeEntry: ${entries.length} 件作成`);

  // ========== WeeklyReview（過去の週分） ==========
  const reviewStart = new Date("2026-01-26");
  const reviewEnd = new Date("2026-04-20");
  const moods = ["great", "good", "normal", "tired", "tough"] as const;

  let reviewCount = 0;
  for (let d = new Date(reviewStart); d <= reviewEnd; d.setDate(d.getDate() + 7)) {
    await prisma.weeklyReview.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        weekStartDate: jstDate(d.getFullYear(), d.getMonth() + 1, d.getDate()),
        completedTaskCount: rand(2, 8),
        mood: pick([...moods]),
      },
    });
    reviewCount++;
  }

  console.warn(`   📝 WeeklyReview: ${reviewCount} 件作成`);
  console.warn("✅ Seed completed!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
