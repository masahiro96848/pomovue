import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { user } from "@external/auth/schema";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "../_logic/goals/mutations";
import { createTask } from "../_logic/tasks/mutations";
import { createTimeEntry } from "../_logic/time-entries/mutations";
import { errorHandler } from "../middleware/error";

import insights from "./insights";

import type { TestDb } from "@/test/utils/create-test-db";
import type { CreateTimeEntryInput } from "../_logic/time-entries/types";
import type { AppEnv, Db } from "../types";

// 認証・DB middleware を介さず、テストが注入した db / userId を context に積むだけの薄いアプリ。
const buildApp = (db: Db, userId: string) => {
  const app = new Hono<AppEnv>();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("db", db);
    c.set("userId", userId);
    await next();
  });
  app.route("/", insights);
  return app;
};

const entry = (
  taskId: string,
  startedAt: string,
  overrides: Partial<CreateTimeEntryInput> = {},
): CreateTimeEntryInput => ({
  taskId,
  startedAt,
  endedAt: new Date(new Date(startedAt).getTime() + 25 * 60_000).toISOString(),
  durationMinutes: 25,
  sessionType: "pomodoro",
  ...overrides,
});

describe("insights routes", () => {
  let ctx: TestDb;
  let appA: Hono<AppEnv>;

  // 「今日」= JST 2026-05-20(水) 14:00 に固定。getTodayJST 等が new Date() を使うため。
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T05:00:00.000Z"));

    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
    appA = buildApp(ctx.db, "user-a");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("GET /", () => {
    it("エントリが無いとき全ての集計が 0 / 空", async () => {
      const res = await appA.request("/");
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: Record<string, unknown> };
      expect(json.data).toEqual({
        totalPomodoros: 0,
        totalMinutes: 0,
        currentStreak: 0,
        longestStreak: 0,
        thisWeek: 0,
        thisWeekMinutes: 0,
        thisWeekActiveDays: 0,
        thisMonth: 0,
        bestDay: null,
        avgPerDay: 0,
        monthlySummary: [],
      });
    });

    it("完了ポモドーロの全期間・今週・今月・月別とストリーク / ベストデイを集計する", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "A" });
      // JST 2026-05-18(月) に 2 件、05-19(火)・05-20(水=今日) に各 1 件（連続 3 日）。
      await createTimeEntry(ctx.db, "user-a", entry(task.id, "2026-05-18T01:00:00.000Z"));
      await createTimeEntry(ctx.db, "user-a", entry(task.id, "2026-05-18T03:00:00.000Z"));
      await createTimeEntry(ctx.db, "user-a", entry(task.id, "2026-05-19T01:00:00.000Z"));
      await createTimeEntry(ctx.db, "user-a", entry(task.id, "2026-05-20T01:00:00.000Z"));

      const res = await appA.request("/");
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: Record<string, unknown> };
      expect(json.data).toEqual({
        totalPomodoros: 4,
        totalMinutes: 100,
        currentStreak: 3,
        longestStreak: 3,
        thisWeek: 4,
        thisWeekMinutes: 100,
        thisWeekActiveDays: 3,
        thisMonth: 4,
        bestDay: { date: "2026-05-18", count: 2 },
        avgPerDay: 1.3,
        monthlySummary: [
          { month: "2026-05", pomodoroCount: 4, totalMinutes: 100, activeDays: 3, avgPerDay: 1.3 },
        ],
      });
    });

    it("未完了（中断）は totalPomodoros に含めない", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "A" });
      await createTimeEntry(ctx.db, "user-a", entry(task.id, "2026-05-20T01:00:00.000Z"));
      await createTimeEntry(
        ctx.db,
        "user-a",
        entry(task.id, "2026-05-20T02:00:00.000Z", { completed: false }),
      );

      const res = await appA.request("/");
      const json = (await res.json()) as { data: { totalPomodoros: number; thisWeek: number } };
      expect(json.data.totalPomodoros).toBe(1);
      expect(json.data.thisWeek).toBe(1);
    });

    it("他ユーザーのエントリは集計に含めない", async () => {
      const taskA = await createTask(ctx.db, "user-a", { title: "A" });
      const taskB = await createTask(ctx.db, "user-b", { title: "B" });
      await createTimeEntry(ctx.db, "user-a", entry(taskA.id, "2026-05-20T01:00:00.000Z"));
      await createTimeEntry(ctx.db, "user-b", entry(taskB.id, "2026-05-20T01:00:00.000Z"));
      await createTimeEntry(ctx.db, "user-b", entry(taskB.id, "2026-05-19T01:00:00.000Z"));

      const res = await appA.request("/");
      const json = (await res.json()) as { data: { totalPomodoros: number } };
      expect(json.data.totalPomodoros).toBe(1);
    });
  });

  describe("GET /streak", () => {
    it("週間目標が未設定のとき weeklyProgress は null", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "A" });
      await createTimeEntry(ctx.db, "user-a", entry(task.id, "2026-05-19T01:00:00.000Z"));
      await createTimeEntry(ctx.db, "user-a", entry(task.id, "2026-05-20T01:00:00.000Z"));

      const res = await appA.request("/streak");
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        data: { currentStreak: number; weeklyProgress: null };
      };
      expect(json.data.currentStreak).toBe(2);
      expect(json.data.weeklyProgress).toBeNull();
    });

    it("週間目標が設定済みのとき completed / goal を返す", async () => {
      await ctx.db.update(user).set({ weeklyPomodoroGoal: 20 }).where(eq(user.id, "user-a"));
      const task = await createTask(ctx.db, "user-a", { title: "A" });
      await createTimeEntry(ctx.db, "user-a", entry(task.id, "2026-05-20T01:00:00.000Z"));

      const res = await appA.request("/streak");
      const json = (await res.json()) as {
        data: { currentStreak: number; weeklyProgress: { completed: number; goal: number } };
      };
      expect(json.data.currentStreak).toBe(1);
      expect(json.data.weeklyProgress).toEqual({ completed: 1, goal: 20 });
    });
  });

  describe("GET /weekly-goal", () => {
    it("エントリが無いとき目標 null・空内訳を返す", async () => {
      const res = await appA.request("/weekly-goal");
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: Record<string, unknown> };
      expect(json.data).toEqual({
        weeklyPomodoroGoal: null,
        completedPomodoros: 0,
        byGoal: [],
      });
    });

    it("週間目標と今週のゴール別完了内訳を返す（件数降順）", async () => {
      await ctx.db.update(user).set({ weeklyPomodoroGoal: 20 }).where(eq(user.id, "user-a"));
      const workGoal = await createGoal(ctx.db, "user-a", { name: "仕事", color: "#f00" });
      const studyGoal = await createGoal(ctx.db, "user-a", { name: "学習", color: "#0f0" });
      const workTask = await createTask(ctx.db, "user-a", { title: "W", goalId: workGoal.id });
      const studyTask = await createTask(ctx.db, "user-a", { title: "S", goalId: studyGoal.id });

      await createTimeEntry(ctx.db, "user-a", entry(workTask.id, "2026-05-19T01:00:00.000Z"));
      await createTimeEntry(ctx.db, "user-a", entry(workTask.id, "2026-05-20T01:00:00.000Z"));
      await createTimeEntry(ctx.db, "user-a", entry(studyTask.id, "2026-05-20T02:00:00.000Z"));

      const res = await appA.request("/weekly-goal");
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        data: {
          weeklyPomodoroGoal: number;
          completedPomodoros: number;
          byGoal: { goalId: string; goalName: string; goalColor: string; donePomodoros: number }[];
        };
      };
      expect(json.data.weeklyPomodoroGoal).toBe(20);
      expect(json.data.completedPomodoros).toBe(3);
      expect(json.data.byGoal).toEqual([
        { goalId: workGoal.id, goalName: "仕事", goalColor: "#f00", donePomodoros: 2 },
        { goalId: studyGoal.id, goalName: "学習", goalColor: "#0f0", donePomodoros: 1 },
      ]);
    });

    it("他ユーザーの完了は含めない", async () => {
      const taskB = await createTask(ctx.db, "user-b", { title: "B" });
      await createTimeEntry(ctx.db, "user-b", entry(taskB.id, "2026-05-20T01:00:00.000Z"));

      const res = await appA.request("/weekly-goal");
      const json = (await res.json()) as { data: { completedPomodoros: number } };
      expect(json.data.completedPomodoros).toBe(0);
    });
  });
});
