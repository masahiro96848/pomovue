import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { uuidv7 } from "uuidv7";

import { user } from "../auth/schema";
import { timestamps } from "./helpers/timestamps";

import type { InferInsertModel, InferSelectModel } from "drizzle-orm";

// PoC 検証用テーブル（旧 Prisma には存在しない）。3f の旧スタック撤去でまとめて削除予定。
export const pocPings = sqliteTable("poc_pings", {
  id: text("id").primaryKey(),
  message: text("message").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

// ゴール — 目標管理の最上位単位
export const goals = sqliteTable(
  "goals",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    color: text("color"),
    status: text("status", { enum: ["active", "completed", "archived"] })
      .notNull()
      .default("active"),
    startDate: text("start_date"), // 日付のみ（ISO "YYYY-MM-DD"）
    endDate: text("end_date"),
    ...timestamps,
  },
  (t) => [index("idx_goals_user_id").on(t.userId)],
);

// タスク — 実行可能な作業単位
export const tasks = sqliteTable(
  "tasks",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    goalId: text("goal_id").references(() => goals.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status", { enum: ["todo", "done"] })
      .notNull()
      .default("todo"),
    priority: text("priority", { enum: ["high"] }),
    scheduledDate: text("scheduled_date"), // 日付のみ（ISO "YYYY-MM-DD"）
    scheduledStartTime: integer("scheduled_start_time", { mode: "timestamp_ms" }),
    scheduledEndTime: integer("scheduled_end_time", { mode: "timestamp_ms" }),
    estimatedPomodoros: integer("estimated_pomodoros"),
    addedToTodayAt: integer("added_to_today_at", { mode: "timestamp_ms" }),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    ...timestamps,
  },
  (t) => [
    index("idx_tasks_user_id").on(t.userId),
    index("idx_tasks_goal_id").on(t.goalId),
    index("idx_tasks_user_added_to_today").on(t.userId, t.addedToTodayAt),
    index("idx_tasks_user_completed").on(t.userId, t.completedAt),
    index("idx_tasks_user_scheduled_date").on(t.userId, t.scheduledDate),
    index("idx_tasks_user_scheduled_date_start").on(
      t.userId,
      t.scheduledDate,
      t.scheduledStartTime,
    ),
  ],
);

// 時間記録 — ポモドーロ / 手動入力の作業ログ
export const timeEntries = sqliteTable(
  "time_entries",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
    endedAt: integer("ended_at", { mode: "timestamp_ms" }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    focusLevel: text("focus_level", { enum: ["high", "medium", "low"] }),
    sessionType: text("session_type", { enum: ["pomodoro", "manual"] }).notNull(),
    completed: integer("completed", { mode: "boolean" }).notNull().default(true),
    interruptionReason: text("interruption_reason", {
      enum: ["external", "self", "meeting", "other"],
    }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("uq_time_entry_session").on(t.userId, t.taskId, t.startedAt),
    index("idx_time_entries_task_id").on(t.taskId),
    index("idx_time_entries_user_started").on(t.userId, t.startedAt),
    index("idx_time_entries_user_completed").on(t.userId, t.completed),
  ],
);

// FCM トークン — デバイスごとの Firebase Cloud Messaging 送信先
export const fcmTokens = sqliteTable(
  "fcm_tokens",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    userAgent: text("user_agent").notNull().default(""),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("uq_fcm_tokens_user_token").on(t.userId, t.token),
    index("idx_fcm_tokens_user_id").on(t.userId),
  ],
);

// ポモドーロ通知スケジュール — Cron がチェックして Push 通知を送信（createdAt のみ）
export const pomodoroSchedules = sqliteTable(
  "pomodoro_schedules",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    notifyAt: integer("notify_at", { mode: "timestamp_ms" }).notNull(),
    sessionStart: integer("session_start", { mode: "timestamp_ms" }).notNull(),
    notified: integer("notified", { mode: "boolean" }).notNull().default(false),
    fcmTokenId: text("fcm_token_id").references(() => fcmTokens.id, { onDelete: "set null" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => [
    index("idx_pomodoro_schedules_notified_notify_at").on(t.notified, t.notifyAt),
    index("idx_pomodoro_schedules_user_id").on(t.userId),
  ],
);

// 週次レビュー — 毎週の振り返り記録
export const weeklyReviews = sqliteTable(
  "weekly_reviews",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    weekStartDate: text("week_start_date").notNull(), // 週の開始日（ISO "YYYY-MM-DD"）
    completedTaskCount: integer("completed_task_count").notNull().default(0),
    nextAction: text("next_action"),
    memo: text("memo"),
    goalSnapshot: integer("goal_snapshot"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("uq_weekly_reviews_user_week").on(t.userId, t.weekStartDate),
    index("idx_weekly_reviews_user_id").on(t.userId),
  ],
);

export type PocPing = InferSelectModel<typeof pocPings>;
export type NewPocPing = InferInsertModel<typeof pocPings>;

export type Goal = InferSelectModel<typeof goals>;
export type NewGoal = InferInsertModel<typeof goals>;

export type Task = InferSelectModel<typeof tasks>;
export type NewTask = InferInsertModel<typeof tasks>;

export type TimeEntry = InferSelectModel<typeof timeEntries>;
export type NewTimeEntry = InferInsertModel<typeof timeEntries>;

export type FcmToken = InferSelectModel<typeof fcmTokens>;
export type NewFcmToken = InferInsertModel<typeof fcmTokens>;

export type PomodoroSchedule = InferSelectModel<typeof pomodoroSchedules>;
export type NewPomodoroSchedule = InferInsertModel<typeof pomodoroSchedules>;

export type WeeklyReview = InferSelectModel<typeof weeklyReviews>;
export type NewWeeklyReview = InferInsertModel<typeof weeklyReviews>;
