import { Hono } from "hono";
import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../_logic/tasks/mutations";
import { createTimeEntry } from "../_logic/time-entries/mutations";
import { errorHandler } from "../middleware/error";

import weeklyReviews from "./weekly-reviews";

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
  app.route("/", weeklyReviews);
  return app;
};

const jsonRequest = (body: unknown, method = "PATCH") => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const entry = (taskId: string, startedAt: string): CreateTimeEntryInput => ({
  taskId,
  startedAt,
  endedAt: new Date(new Date(startedAt).getTime() + 25 * 60_000).toISOString(),
  durationMinutes: 25,
  sessionType: "pomodoro",
});

describe("weekly-reviews routes", () => {
  let ctx: TestDb;
  let appA: Hono<AppEnv>;
  let appB: Hono<AppEnv>;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
    appA = buildApp(ctx.db, "user-a");
    appB = buildApp(ctx.db, "user-b");
  });

  describe("GET /", () => {
    it("エントリが無いとき review/stats は null", async () => {
      const res = await appA.request("/?start=2026-05-17");
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        data: { review: null; prevWeekSummary: null; stats: null; navigation: unknown };
      };
      expect(json.data.review).toBeNull();
      expect(json.data.stats).toBeNull();
      expect(json.data.prevWeekSummary).toBeNull();
      expect(json.data.navigation).toEqual({ prevWeekStart: null, nextWeekStart: null });
    });

    it("対象週の集計を { data } で返す", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "A" });
      await createTimeEntry(ctx.db, "user-a", entry(task.id, "2026-05-18T01:00:00.000Z"));
      await createTimeEntry(ctx.db, "user-a", entry(task.id, "2026-05-20T01:00:00.000Z"));

      const res = await appA.request("/?start=2026-05-17");
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        data: {
          review: { weekStartDate: string; weekEndDate: string; pomodoroCount: number };
          prevWeekSummary: unknown;
          stats: { byDayOfWeek: unknown[] };
        };
      };
      expect(json.data.review.weekStartDate).toBe("2026-05-17");
      expect(json.data.review.weekEndDate).toBe("2026-05-23");
      expect(json.data.review.pomodoroCount).toBe(2);
      expect(json.data.stats.byDayOfWeek).toHaveLength(7);
      expect(json.data.prevWeekSummary).toBeNull();
    });

    it("他ユーザーのエントリは集計に含めない", async () => {
      const taskA = await createTask(ctx.db, "user-a", { title: "A" });
      const taskB = await createTask(ctx.db, "user-b", { title: "B" });
      await createTimeEntry(ctx.db, "user-a", entry(taskA.id, "2026-05-18T01:00:00.000Z"));
      await createTimeEntry(ctx.db, "user-b", entry(taskB.id, "2026-05-19T01:00:00.000Z"));

      const res = await appA.request("/?start=2026-05-17");
      const json = (await res.json()) as { data: { review: { pomodoroCount: number } } };
      expect(json.data.review.pomodoroCount).toBe(1);
    });

    it("不正な start クエリは 422", async () => {
      const res = await appA.request("/?start=invalid");
      expect(res.status).toBe(422);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("validation_error");
    });
  });

  describe("PATCH /", () => {
    it("メモを upsert して { data } を返す", async () => {
      const res = await appA.request(
        "/",
        jsonRequest({ weekStartDate: "2026-05-17", nextAction: "朝活", memo: "集中できた" }),
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { nextAction: string; memo: string } };
      expect(json.data).toEqual({ nextAction: "朝活", memo: "集中できた" });
    });

    it("weekStartDate が無いと 422", async () => {
      const res = await appA.request("/", jsonRequest({ memo: "x" }));
      expect(res.status).toBe(422);
    });

    it("memo が 2000 文字超で 422", async () => {
      const res = await appA.request(
        "/",
        jsonRequest({ weekStartDate: "2026-05-17", memo: "a".repeat(2001) }),
      );
      expect(res.status).toBe(422);
    });
  });
});
