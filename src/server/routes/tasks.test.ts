import { Hono } from "hono";
import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createGoal } from "../_logic/goals/mutations";
import { createTask } from "../_logic/tasks/mutations";
import { errorHandler } from "../middleware/error";

import tasks from "./tasks";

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
  app.route("/", tasks);
  return app;
};

const jsonRequest = (body: unknown) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

describe("tasks routes", () => {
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
    it("本人のタスクだけを { data } で返す", async () => {
      await createTask(ctx.db, "user-a", { title: "A-1" });
      await createTask(ctx.db, "user-b", { title: "B-1" });

      const res = await appA.request("/");
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { title: string }[] };
      expect(json.data).toHaveLength(1);
      expect(json.data[0]?.title).toBe("A-1");
    });

    it("status クエリで絞り込む", async () => {
      await createTask(ctx.db, "user-a", { title: "todo" });
      const done = await createTask(ctx.db, "user-a", { title: "done" });
      await appA.request(`/${done.id}`, { ...jsonRequest({ status: "done" }), method: "PATCH" });

      const res = await appA.request("/?status=done");
      const json = (await res.json()) as { data: { title: string }[] };
      expect(json.data).toHaveLength(1);
      expect(json.data[0]?.title).toBe("done");
    });

    it("goalId クエリで絞り込む", async () => {
      const goal = await createGoal(ctx.db, "user-a", { name: "G" });
      await createTask(ctx.db, "user-a", { title: "紐付き", goalId: goal.id });
      await createTask(ctx.db, "user-a", { title: "未紐付け" });

      const res = await appA.request(`/?goalId=${goal.id}`);
      const json = (await res.json()) as { data: { title: string }[] };
      expect(json.data).toHaveLength(1);
      expect(json.data[0]?.title).toBe("紐付き");
    });

    it("不正な status クエリは 422", async () => {
      const res = await appA.request("/?status=invalid");
      expect(res.status).toBe(422);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("validation_error");
    });
  });

  describe("GET /calendar", () => {
    it("表示範囲の予定（全status）+ インボックス todo を返す", async () => {
      await createTask(ctx.db, "user-a", {
        title: "範囲内",
        scheduledDate: "2026-06-09",
        scheduledStartTime: "2026-06-09T09:00:00.000Z",
        scheduledEndTime: "2026-06-09T09:30:00.000Z",
      });
      await createTask(ctx.db, "user-a", {
        title: "範囲外",
        scheduledDate: "2026-06-01",
        scheduledStartTime: "2026-06-01T09:00:00.000Z",
        scheduledEndTime: "2026-06-01T09:30:00.000Z",
      });
      await createTask(ctx.db, "user-a", { title: "インボックス" });

      const res = await appA.request("/calendar?from=2026-06-09&to=2026-06-09");
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { title: string }[] };
      expect(json.data.map((t) => t.title).sort()).toEqual(["インボックス", "範囲内"]);
    });

    it("他ユーザーのタスクは返さない", async () => {
      await createTask(ctx.db, "user-b", { title: "B のインボックス" });
      const res = await appA.request("/calendar?from=2026-06-09&to=2026-06-09");
      const json = (await res.json()) as { data: unknown[] };
      expect(json.data).toEqual([]);
    });

    it("from / to が無いと 422", async () => {
      const res = await appA.request("/calendar");
      expect(res.status).toBe(422);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("validation_error");
    });

    it("from が to より後なら 422", async () => {
      const res = await appA.request("/calendar?from=2026-06-11&to=2026-06-09");
      expect(res.status).toBe(422);
    });
  });

  describe("POST /", () => {
    it("正常な入力で 201 と { data } を返す", async () => {
      const res = await appA.request("/", jsonRequest({ title: "新規タスク" }));
      expect(res.status).toBe(201);
      const json = (await res.json()) as { data: { title: string; userId: string } };
      expect(json.data.title).toBe("新規タスク");
      expect(json.data.userId).toBe("user-a");
    });

    it("title が空なら 422", async () => {
      const res = await appA.request("/", jsonRequest({ title: "" }));
      expect(res.status).toBe(422);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("validation_error");
    });

    it("scheduledEndTime が scheduledStartTime より前なら 422", async () => {
      const res = await appA.request(
        "/",
        jsonRequest({
          title: "x",
          scheduledStartTime: "2026-06-10T10:00:00.000Z",
          scheduledEndTime: "2026-06-10T09:00:00.000Z",
        }),
      );
      expect(res.status).toBe(422);
    });

    it("他ユーザーのゴールを指定すると 404", async () => {
      const goal = await createGoal(ctx.db, "user-b", { name: "B のゴール" });
      const res = await appA.request("/", jsonRequest({ title: "x", goalId: goal.id }));
      expect(res.status).toBe(404);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("not_found");
    });
  });

  describe("GET /:id", () => {
    it("本人のタスクを 200 で返す", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "対象" });
      const res = await appA.request(`/${task.id}`);
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { id: string } };
      expect(json.data.id).toBe(task.id);
    });

    it("他ユーザーのタスクは 404", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "A のタスク" });
      const res = await appB.request(`/${task.id}`);
      expect(res.status).toBe(404);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("not_found");
    });
  });

  describe("PATCH /:id", () => {
    it("本人のタスクを更新できる", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "旧" });
      const res = await appA.request(`/${task.id}`, {
        ...jsonRequest({ title: "新", status: "done" }),
        method: "PATCH",
      });
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { title: string; status: string } };
      expect(json.data.title).toBe("新");
      expect(json.data.status).toBe("done");
    });

    it("他ユーザーのタスクは更新できず 404", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "A のタスク" });
      const res = await appB.request(`/${task.id}`, {
        ...jsonRequest({ title: "乗っ取り" }),
        method: "PATCH",
      });
      expect(res.status).toBe(404);
    });

    it("不正な入力は 422", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "旧" });
      const res = await appA.request(`/${task.id}`, {
        ...jsonRequest({ status: "invalid" }),
        method: "PATCH",
      });
      expect(res.status).toBe(422);
    });
  });

  describe("DELETE /:id", () => {
    it("本人のタスクを削除すると 204", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "削除対象" });
      const res = await appA.request(`/${task.id}`, { method: "DELETE" });
      expect(res.status).toBe(204);
    });

    it("他ユーザーのタスクは削除できず 404", async () => {
      const task = await createTask(ctx.db, "user-a", { title: "A のタスク" });
      const res = await appB.request(`/${task.id}`, { method: "DELETE" });
      expect(res.status).toBe(404);
    });
  });
});
