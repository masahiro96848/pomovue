import { Hono } from "hono";
import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "../_logic/goals/create-goal";
import { errorHandler } from "../middleware/error";

import goals from "./goals";

import type { TestDb } from "@/test/utils/create-test-db";
import type { AppEnv, Db } from "../types";

// 認証・DB middleware を介さず、テストが注入した db / userId を context に積むだけの薄いアプリ。
// HTTP 層（バリデーション・ステータス・レスポンス整形）の検証に集中する。
const buildApp = (db: Db, userId: string) => {
  const app = new Hono<AppEnv>();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("db", db);
    c.set("userId", userId);
    await next();
  });
  app.route("/", goals);
  return app;
};

const jsonRequest = (body: unknown) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

describe("goals routes", () => {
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
    it("本人のゴールだけを { data } で返す", async () => {
      await createGoal(ctx.db, "user-a", { name: "A-1" });
      await createGoal(ctx.db, "user-b", { name: "B-1" });

      const res = await appA.request("/");
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { name: string }[] };
      expect(json.data).toHaveLength(1);
      expect(json.data[0]?.name).toBe("A-1");
    });

    it("status クエリで絞り込む", async () => {
      await createGoal(ctx.db, "user-a", { name: "active" });
      const completed = await createGoal(ctx.db, "user-a", { name: "completed" });
      await appA.request(`/${completed.id}`, {
        ...jsonRequest({ status: "completed" }),
        method: "PATCH",
      });

      const res = await appA.request("/?status=completed");
      const json = (await res.json()) as { data: { name: string }[] };
      expect(json.data).toHaveLength(1);
      expect(json.data[0]?.name).toBe("completed");
    });

    it("不正な status クエリは 422", async () => {
      const res = await appA.request("/?status=invalid");
      expect(res.status).toBe(422);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("validation_error");
    });
  });

  describe("POST /", () => {
    it("正常な入力で 201 と { data } を返す", async () => {
      const res = await appA.request("/", jsonRequest({ name: "新規ゴール" }));
      expect(res.status).toBe(201);
      const json = (await res.json()) as { data: { name: string; userId: string } };
      expect(json.data.name).toBe("新規ゴール");
      expect(json.data.userId).toBe("user-a");
    });

    it("name が空なら 422", async () => {
      const res = await appA.request("/", jsonRequest({ name: "" }));
      expect(res.status).toBe(422);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("validation_error");
    });

    it("endDate が startDate より前なら 422", async () => {
      const res = await appA.request(
        "/",
        jsonRequest({ name: "x", startDate: "2026-12-31", endDate: "2026-01-01" }),
      );
      expect(res.status).toBe(422);
    });
  });

  describe("GET /:id", () => {
    it("本人のゴールを 200 で返す", async () => {
      const goal = await createGoal(ctx.db, "user-a", { name: "対象" });
      const res = await appA.request(`/${goal.id}`);
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { id: string } };
      expect(json.data.id).toBe(goal.id);
    });

    it("他ユーザーのゴールは 404", async () => {
      const goal = await createGoal(ctx.db, "user-a", { name: "A のゴール" });
      const res = await appB.request(`/${goal.id}`);
      expect(res.status).toBe(404);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("not_found");
    });
  });

  describe("PATCH /:id", () => {
    it("本人のゴールを更新できる", async () => {
      const goal = await createGoal(ctx.db, "user-a", { name: "旧" });
      const res = await appA.request(`/${goal.id}`, {
        ...jsonRequest({ name: "新" }),
        method: "PATCH",
      });
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { name: string } };
      expect(json.data.name).toBe("新");
    });

    it("他ユーザーのゴールは更新できず 404", async () => {
      const goal = await createGoal(ctx.db, "user-a", { name: "A のゴール" });
      const res = await appB.request(`/${goal.id}`, {
        ...jsonRequest({ name: "乗っ取り" }),
        method: "PATCH",
      });
      expect(res.status).toBe(404);
    });

    it("不正な入力は 422", async () => {
      const goal = await createGoal(ctx.db, "user-a", { name: "旧" });
      const res = await appA.request(`/${goal.id}`, {
        ...jsonRequest({ status: "invalid" }),
        method: "PATCH",
      });
      expect(res.status).toBe(422);
    });
  });

  describe("DELETE /:id", () => {
    it("本人のゴールを削除すると 204", async () => {
      const goal = await createGoal(ctx.db, "user-a", { name: "削除対象" });
      const res = await appA.request(`/${goal.id}`, { method: "DELETE" });
      expect(res.status).toBe(204);
    });

    it("他ユーザーのゴールは削除できず 404", async () => {
      const goal = await createGoal(ctx.db, "user-a", { name: "A のゴール" });
      const res = await appB.request(`/${goal.id}`, { method: "DELETE" });
      expect(res.status).toBe(404);
    });
  });
});
