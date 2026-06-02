import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { user } from "@external/auth/schema";

import { createTestDb } from "@/test/utils/create-test-db";

import { fetchReviewNotes } from "../_logic/weekly-reviews/fetch-review-notes";
import { errorHandler } from "../middleware/error";

import settings from "./settings";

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
  app.route("/", settings);
  return app;
};

describe("settings routes", () => {
  let ctx: TestDb;
  let appA: Hono<AppEnv>;

  // 「今日」= 2026-05-20(水)。週開始(日曜 UTC)は 2026-05-17。
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T05:00:00.000Z"));

    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    appA = buildApp(ctx.db, "user-a");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("GET /profile", () => {
    it("本人のプロフィールを返す", async () => {
      const res = await appA.request("/profile");
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: Record<string, unknown> };
      expect(json.data).toMatchObject({
        id: "user-a",
        email: "user-a@example.com",
        name: "Test User user-a",
        timezone: "Asia/Tokyo",
        weeklyPomodoroGoal: null,
      });
    });
  });

  describe("PATCH /profile", () => {
    it("名前を更新して最新プロフィールを返す", async () => {
      const res = await appA.request("/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "新しい名前" }),
      });
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { name: string } };
      expect(json.data.name).toBe("新しい名前");
    });

    it("空の名前は 422", async () => {
      const res = await appA.request("/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "" }),
      });
      expect(res.status).toBe(422);
    });
  });

  describe("PATCH /weekly-goal", () => {
    it("applyFrom 省略時は this_week 扱いで goalSnapshot に反映する", async () => {
      const res = await appA.request("/weekly-goal", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ weeklyPomodoroGoal: 25 }),
      });
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        data: { weeklyPomodoroGoal: number; applyFrom: string };
      };
      expect(json.data).toEqual({ weeklyPomodoroGoal: 25, applyFrom: "this_week" });

      const notes = await fetchReviewNotes(ctx.db, "user-a", "2026-05-17");
      expect(notes?.goalSnapshot).toBe(25);
    });

    it("next_week は週次レビューに反映しない", async () => {
      const res = await appA.request("/weekly-goal", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ weeklyPomodoroGoal: 30, applyFrom: "next_week" }),
      });
      expect(res.status).toBe(200);

      const notes = await fetchReviewNotes(ctx.db, "user-a", "2026-05-17");
      expect(notes).toBeNull();
    });

    it("範囲外（51）は 422", async () => {
      const res = await appA.request("/weekly-goal", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ weeklyPomodoroGoal: 51 }),
      });
      expect(res.status).toBe(422);
    });
  });

  describe("DELETE /account", () => {
    it("論理削除して deletedAt を返す", async () => {
      const res = await appA.request("/account", { method: "DELETE" });
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { deletedAt: string } };
      expect(typeof json.data.deletedAt).toBe("string");

      const rows = await ctx.db
        .select({ deletedAt: user.deletedAt })
        .from(user)
        .where(eq(user.id, "user-a"));
      expect(rows[0]?.deletedAt).toBeInstanceOf(Date);
    });
  });
});
