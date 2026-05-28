/**
 * カジュアルユーザー — 2週間ほど使っているライトユーザー
 *
 * 検証ポイント:
 * - 機能ゲートの境目テスト（ゴール解放: 3ポモドーロ、振り返り/インサイト解放: 10ポモドーロ）
 * - ポモドーロ数が少ないインサイト表示
 * - ゴール1つだけの状態
 * - 振り返り未実施の週がある状態
 * - タスクが少ない（5個）カンバン表示
 */

import { randomUUID } from "crypto";

import { prisma } from "../client";
import { buildScheduledFields, jst, jstDate, pick, rand } from "../helpers";

import type { PersonaDef, ScheduledTaskDef, TaskDef } from "../types";

// ---------- ペルソナ定義 ----------

export const CASUAL_USER: PersonaDef = {
  email: "test003@sample.com",
  password: "password",
  name: "ライトユーザー",
  label: "カジュアルユーザー",
};

// ---------- データ定義 ----------

// 今日に 1 件、明日に 1 件スケジュール
const SCHEDULED_TASKS: ScheduledTaskDef[] = [
  {
    goalName: "副業",
    title: "案件提案書の作成",
    status: "todo",
    priority: "high",
    schedule: { dayOffset: 0, startHour: 10, durationMinutes: 60 },
  },
  {
    goalName: "副業",
    title: "ブログ記事を書く",
    status: "todo",
    schedule: { dayOffset: 1, startHour: 14, durationMinutes: 90 },
  },
];

const INBOX_TASKS: TaskDef[] = [
  { goalName: "副業", title: "ポートフォリオ更新", status: "done", priority: "high" },
  { goalName: "", title: "確定申告の準備", status: "todo" },
  { goalName: "", title: "部屋の掃除", status: "done" },
];

// ---------- メイン ----------

export async function seedCasualUser(userId: string): Promise<void> {
  const label = CASUAL_USER.label;

  // ゴール（1つだけ）
  const goal = await prisma.goal.create({
    data: {
      id: randomUUID(),
      userId,
      name: "副業",
      description: "フリーランス案件の準備",
      color: "#EC4899",
      status: "active",
    },
  });
  console.warn(`   [${label}] Goal: 1 件作成`);

  // タスク（スケジュール済み + Inbox）
  const taskIds: { id: string }[] = [];

  for (const def of SCHEDULED_TASKS) {
    const goalId = def.goalName === "副業" ? goal.id : null;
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
    taskIds.push({ id: task.id });
  }

  for (const def of INBOX_TASKS) {
    const goalId = def.goalName === "副業" ? goal.id : null;
    const task = await prisma.task.create({
      data: {
        id: randomUUID(),
        userId,
        goalId,
        title: def.title,
        status: def.status,
        priority: def.priority ?? null,
        completedAt: def.status === "done" ? new Date("2026-04-25") : null,
      },
    });
    taskIds.push({ id: task.id });
  }

  const totalTasks = SCHEDULED_TASKS.length + INBOX_TASKS.length;
  console.warn(
    `   [${label}] Task: ${totalTasks} 件作成（スケジュール ${SCHEDULED_TASKS.length} / Inbox ${INBOX_TASKS.length}）`,
  );

  // TimeEntry（10件 — ゲート解放の境目）
  const entryCount = 10;
  let created = 0;
  const baseDate = new Date("2026-04-18");

  for (let day = 0; day < 14 && created < entryCount; day++) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + day);
    const dow = d.getDay();

    if ((dow === 0 || dow === 6) && Math.random() < 0.5) continue;

    const dailyCount = rand(0, 2);
    for (let i = 0; i < dailyCount && created < entryCount; i++) {
      const task = pick(taskIds);
      const hour = pick([10, 14, 20]);
      const startedAt = jst(d.getFullYear(), d.getMonth() + 1, d.getDate(), hour, 0);
      const endedAt = new Date(startedAt.getTime() + 25 * 60 * 1000);

      await prisma.timeEntry.create({
        data: {
          id: randomUUID(),
          userId,
          taskId: task.id,
          startedAt,
          endedAt,
          durationMinutes: 25,
          focusLevel: pick(["high", "medium"] as const),
          sessionType: "pomodoro",
          completed: true,
          interruptionReason: null,
        },
      });
      created++;
    }
  }
  console.warn(`   [${label}] TimeEntry: ${created} 件作成`);

  // WeeklyReview（1件のみ）
  await prisma.weeklyReview.create({
    data: {
      id: randomUUID(),
      userId,
      weekStartDate: jstDate(2026, 4, 20),
      completedTaskCount: rand(1, 3),
    },
  });
  console.warn(`   [${label}] WeeklyReview: 1 件作成`);
}
