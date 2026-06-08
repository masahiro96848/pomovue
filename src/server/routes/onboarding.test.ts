import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { beforeEach, describe, expect, it } from "vitest";

import { user } from "@external/auth/schema";

import { createTestDb } from "@/test/utils/create-test-db";

import { errorHandler } from "../middleware/error";

import onboarding from "./onboarding";

import type { TestDb } from "@/test/utils/create-test-db";
import type { AppEnv, Db } from "../types";

const buildApp = (db: Db, userId: string) => {
  const app = new Hono<AppEnv>();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("db", db);
    c.set("userId", userId);
    await next();
  });
  app.route("/", onboarding);
  return app;
};

const post = (app: Hono<AppEnv>, body: unknown) =>
  app.request("/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("onboarding routes", () => {
  let ctx: TestDb;
  let appA: Hono<AppEnv>;

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    appA = buildApp(ctx.db, "user-a");
  });

  describe("POST /", () => {
    it("ゴールなしで完了し 201・onboardedAt を返す", async () => {
      const res = await post(appA, { weeklyPomodoroGoal: 12, usagePurpose: "5-10" });
      expect(res.status).toBe(201);
      const json = (await res.json()) as {
        data: {
          onboardedAt: string;
          weeklyPomodoroGoal: number;
          usagePurpose: string | null;
          goal: unknown;
        };
      };
      expect(typeof json.data.onboardedAt).toBe("string");
      expect(json.data.weeklyPomodoroGoal).toBe(12);
      expect(json.data.usagePurpose).toBe("5-10");
      expect(json.data.goal).toBeNull();

      const [row] = await ctx.db.select().from(user).where(eq(user.id, "user-a"));
      expect(row?.onboardedAt).toBeInstanceOf(Date);
    });

    it("ゴール指定時はゴールを作成して返す", async () => {
      const res = await post(appA, {
        weeklyPomodoroGoal: 25,
        goal: { name: "英語学習", color: "#f97316" },
      });
      expect(res.status).toBe(201);
      const json = (await res.json()) as { data: { goal: { name: string } | null } };
      expect(json.data.goal?.name).toBe("英語学習");
    });

    it("週間目標が範囲外（51）は 422", async () => {
      const res = await post(appA, { weeklyPomodoroGoal: 51 });
      expect(res.status).toBe(422);
    });

    it("usagePurpose が不正値は 422", async () => {
      const res = await post(appA, { weeklyPomodoroGoal: 10, usagePurpose: "invalid" });
      expect(res.status).toBe(422);
    });
  });
});
