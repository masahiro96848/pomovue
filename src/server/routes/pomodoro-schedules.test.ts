import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { beforeEach, describe, expect, it } from "vitest";

import { pomodoroSchedules } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { createPomodoroSchedule } from "../_logic/pomodoro-schedules/mutations";
import { createTask } from "../_logic/tasks/mutations";
import { errorHandler } from "../middleware/error";

import pomodoroSchedulesRoute from "./pomodoro-schedules";

import type { TestDb } from "@/test/utils/create-test-db";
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
  app.route("/", pomodoroSchedulesRoute);
  return app;
};

const jsonRequest = (body: unknown, method = "POST") => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const scheduleBody = (taskId: string, overrides: Record<string, unknown> = {}) => ({
  taskId,
  notifyAt: "2026-06-01T10:25:00.000Z",
  sessionStart: "2026-06-01T10:00:00.000Z",
  ...overrides,
});

describe("pomodoro-schedules routes", () => {
  let ctx: TestDb;
  let appA: Hono<AppEnv>;
  let taskA: { id: string };

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
    appA = buildApp(ctx.db, "user-a");
    taskA = await createTask(ctx.db, "user-a", { title: "A のタスク" });
  });

  describe("POST /", () => {
    it("作成は 201 と { data } を返す", async () => {
      const res = await appA.request("/", jsonRequest(scheduleBody(taskA.id)));
      expect(res.status).toBe(201);
      const json = (await res.json()) as { data: { taskId: string; notified: boolean } };
      expect(json.data.taskId).toBe(taskA.id);
      expect(json.data.notified).toBe(false);
    });

    it("再作成は未通知スケジュールを置き換える（1 件のみ）", async () => {
      await appA.request("/", jsonRequest(scheduleBody(taskA.id)));
      const res = await appA.request(
        "/",
        jsonRequest(scheduleBody(taskA.id, { notifyAt: "2026-06-01T11:25:00.000Z" })),
      );
      expect(res.status).toBe(201);

      const rows = await ctx.db
        .select()
        .from(pomodoroSchedules)
        .where(eq(pomodoroSchedules.userId, "user-a"));
      expect(rows).toHaveLength(1);
    });

    it("他ユーザーのタスクを指定すると 404", async () => {
      const taskB = await createTask(ctx.db, "user-b", { title: "B のタスク" });
      const res = await appA.request("/", jsonRequest(scheduleBody(taskB.id)));
      expect(res.status).toBe(404);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("not_found");
    });

    it("notifyAt の形式が不正なら 422", async () => {
      const res = await appA.request("/", jsonRequest(scheduleBody(taskA.id, { notifyAt: "bad" })));
      expect(res.status).toBe(422);
    });

    it("taskId が無いと 422", async () => {
      const res = await appA.request(
        "/",
        jsonRequest({
          notifyAt: "2026-06-01T10:25:00.000Z",
          sessionStart: "2026-06-01T10:00:00.000Z",
        }),
      );
      expect(res.status).toBe(422);
    });
  });

  describe("DELETE /", () => {
    it("未通知スケジュールを全削除し 200 { deleted: true } を返す", async () => {
      await createPomodoroSchedule(ctx.db, "user-a", scheduleBody(taskA.id));
      const res = await appA.request("/", { method: "DELETE" });
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { deleted: boolean } };
      expect(json.data.deleted).toBe(true);

      const rows = await ctx.db
        .select()
        .from(pomodoroSchedules)
        .where(eq(pomodoroSchedules.userId, "user-a"));
      expect(rows).toHaveLength(0);
    });

    it("他ユーザーのスケジュールは削除しない", async () => {
      const taskB = await createTask(ctx.db, "user-b", { title: "B" });
      await createPomodoroSchedule(ctx.db, "user-b", scheduleBody(taskB.id));

      await appA.request("/", { method: "DELETE" });

      const rows = await ctx.db
        .select()
        .from(pomodoroSchedules)
        .where(eq(pomodoroSchedules.userId, "user-b"));
      expect(rows).toHaveLength(1);
    });
  });
});
