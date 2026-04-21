import "dotenv/config";
import { randomUUID } from "crypto";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function cleanup() {
  // 外部キー制約の順序に従って削除
  await prisma.timeEntry.deleteMany();
  await prisma.weeklyReview.deleteMany();
  await prisma.task.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.goal.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  console.warn("🌱 Seeding database...");

  await cleanup();

  // ユーザー
  const user = await prisma.user.create({
    data: {
      id: randomUUID(),
      email: "dev@example.com",
      name: "開発ユーザー",
      timezone: "Asia/Tokyo",
    },
  });

  // ゴール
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

  const goalPersonal = await prisma.goal.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      name: "個人開発",
      description: "個人プロジェクト・学習",
      color: "#10B981",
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

  // マイルストーン
  const milestoneQ2 = await prisma.milestone.create({
    data: {
      id: randomUUID(),
      goalId: goalWork.id,
      title: "Q2 目標達成",
      description: "Q2 の KPI を達成する",
      status: "open",
      startDate: new Date("2026-04-01"),
      endDate: new Date("2026-06-30"),
    },
  });

  const milestoneMvp = await prisma.milestone.create({
    data: {
      id: randomUUID(),
      goalId: goalPersonal.id,
      title: "MVP リリース",
      description: "最低限の機能でリリースする",
      status: "open",
      startDate: new Date("2026-04-01"),
      endDate: new Date("2026-05-31"),
    },
  });

  // タスク（仕事）
  const taskReport = await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalWork.id,
      milestoneId: milestoneQ2.id,
      title: "週次レポート作成",
      status: "done",
      priority: "high",
      completedAt: new Date("2026-04-18"),
    },
  });

  const taskApiReview = await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalWork.id,
      milestoneId: milestoneQ2.id,
      title: "API 設計レビュー",
      status: "in_progress",
      priority: "high",
    },
  });

  await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalWork.id,
      milestoneId: milestoneQ2.id,
      title: "ドキュメント更新",
      status: "todo",
      priority: "medium",
    },
  });

  await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalWork.id,
      title: "チームミーティング資料準備",
      status: "todo",
      priority: "low",
    },
  });

  // タスク（個人開発）
  const taskPrisma = await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalPersonal.id,
      milestoneId: milestoneMvp.id,
      title: "Prisma スキーマ設計",
      status: "done",
      priority: "high",
      completedAt: new Date("2026-04-15"),
    },
  });

  const taskAuth = await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalPersonal.id,
      milestoneId: milestoneMvp.id,
      title: "認証フロー実装",
      status: "done",
      priority: "high",
      completedAt: new Date("2026-04-17"),
    },
  });

  const taskDashboard = await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalPersonal.id,
      milestoneId: milestoneMvp.id,
      title: "ダッシュボード UI 作成",
      status: "in_progress",
      priority: "medium",
    },
  });

  await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalPersonal.id,
      title: "テスト環境構築",
      status: "todo",
      priority: "medium",
    },
  });

  await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalPersonal.id,
      title: "CI/CD パイプライン設定",
      status: "todo",
      priority: "low",
    },
  });

  // タスク（健康）
  const taskRunning = await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalHealth.id,
      title: "ランニング 5km",
      status: "done",
      priority: "medium",
      completedAt: new Date("2026-04-19"),
    },
  });

  await prisma.task.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      goalId: goalHealth.id,
      title: "ストレッチルーティン作成",
      status: "todo",
      priority: "low",
    },
  });

  // TimeEntry（直近1週間分）
  const timeEntries = [
    {
      taskId: taskReport.id,
      goalId: goalWork.id,
      startedAt: new Date("2026-04-18T09:00:00+09:00"),
      endedAt: new Date("2026-04-18T09:25:00+09:00"),
      durationMinutes: 25,
      focusLevel: "high" as const,
      sessionType: "pomodoro" as const,
    },
    {
      taskId: taskReport.id,
      goalId: goalWork.id,
      startedAt: new Date("2026-04-18T09:30:00+09:00"),
      endedAt: new Date("2026-04-18T09:55:00+09:00"),
      durationMinutes: 25,
      focusLevel: "high" as const,
      sessionType: "pomodoro" as const,
    },
    {
      taskId: taskPrisma.id,
      goalId: goalPersonal.id,
      startedAt: new Date("2026-04-17T20:00:00+09:00"),
      endedAt: new Date("2026-04-17T20:25:00+09:00"),
      durationMinutes: 25,
      focusLevel: "medium" as const,
      sessionType: "pomodoro" as const,
    },
    {
      taskId: taskAuth.id,
      goalId: goalPersonal.id,
      startedAt: new Date("2026-04-17T20:30:00+09:00"),
      endedAt: new Date("2026-04-17T21:00:00+09:00"),
      durationMinutes: 30,
      focusLevel: "high" as const,
      sessionType: "manual" as const,
    },
    {
      taskId: taskRunning.id,
      goalId: goalHealth.id,
      startedAt: new Date("2026-04-19T07:00:00+09:00"),
      endedAt: new Date("2026-04-19T07:30:00+09:00"),
      durationMinutes: 30,
      focusLevel: "medium" as const,
      sessionType: "manual" as const,
    },
    {
      taskId: taskApiReview.id,
      goalId: goalWork.id,
      startedAt: new Date("2026-04-21T10:00:00+09:00"),
      endedAt: new Date("2026-04-21T10:25:00+09:00"),
      durationMinutes: 25,
      focusLevel: "high" as const,
      sessionType: "pomodoro" as const,
    },
    {
      taskId: taskDashboard.id,
      goalId: goalPersonal.id,
      startedAt: new Date("2026-04-20T14:00:00+09:00"),
      endedAt: new Date("2026-04-20T14:25:00+09:00"),
      durationMinutes: 25,
      focusLevel: "low" as const,
      sessionType: "pomodoro" as const,
    },
  ];

  for (const entry of timeEntries) {
    await prisma.timeEntry.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        ...entry,
      },
    });
  }

  // WeeklyReview
  await prisma.weeklyReview.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      weekStartDate: new Date("2026-04-14"),
      completedTaskCount: 4,
      mood: "good",
      reflection: "今週は認証フローの実装が完了した。来週はダッシュボードの UI に集中する。",
    },
  });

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
