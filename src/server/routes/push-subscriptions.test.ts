import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { beforeEach, describe, expect, it } from "vitest";

import { fcmTokens } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { upsertFcmToken } from "../_logic/push-subscriptions/mutations";
import { errorHandler } from "../middleware/error";

import pushSubscriptions from "./push-subscriptions";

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
  app.route("/", pushSubscriptions);
  return app;
};

const jsonRequest = (body: unknown, method = "POST") => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

describe("push-subscriptions routes", () => {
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

  describe("POST /", () => {
    it("新規登録は 201 と { data } を返す", async () => {
      const res = await appA.request("/", jsonRequest({ token: "tok-1", userAgent: "Chrome" }));
      expect(res.status).toBe(201);
      const json = (await res.json()) as { data: { token: string; userId: string } };
      expect(json.data.token).toBe("tok-1");
      expect(json.data.userId).toBe("user-a");
    });

    it("同一トークンの再送は userAgent を更新する（201・行は増えない）", async () => {
      await appA.request("/", jsonRequest({ token: "tok-1", userAgent: "Chrome" }));
      const res = await appA.request("/", jsonRequest({ token: "tok-1", userAgent: "Safari" }));
      expect(res.status).toBe(201);
      const json = (await res.json()) as { data: { userAgent: string } };
      expect(json.data.userAgent).toBe("Safari");

      const rows = await ctx.db.select().from(fcmTokens).where(eq(fcmTokens.userId, "user-a"));
      expect(rows).toHaveLength(1);
    });

    it("token が無いと 422", async () => {
      const res = await appA.request("/", jsonRequest({ userAgent: "Chrome" }));
      expect(res.status).toBe(422);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("validation_error");
    });
  });

  describe("DELETE /", () => {
    it("本人のトークンを削除し 200 { deleted: true } を返す", async () => {
      await upsertFcmToken(ctx.db, "user-a", { token: "tok-1" });
      const res = await appA.request("/", jsonRequest({ token: "tok-1" }, "DELETE"));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { deleted: boolean } };
      expect(json.data.deleted).toBe(true);

      const rows = await ctx.db.select().from(fcmTokens).where(eq(fcmTokens.userId, "user-a"));
      expect(rows).toHaveLength(0);
    });

    it("他ユーザーの同一トークンは削除しない", async () => {
      await upsertFcmToken(ctx.db, "user-a", { token: "tok-shared" });
      await upsertFcmToken(ctx.db, "user-b", { token: "tok-shared" });

      await appB.request("/", jsonRequest({ token: "tok-shared" }, "DELETE"));

      const rows = await ctx.db.select().from(fcmTokens).where(eq(fcmTokens.token, "tok-shared"));
      expect(rows).toHaveLength(1);
      expect(rows[0]?.userId).toBe("user-a");
    });

    it("token が無いと 422", async () => {
      const res = await appA.request("/", jsonRequest({}, "DELETE"));
      expect(res.status).toBe(422);
    });
  });
});
