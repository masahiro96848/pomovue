import { Hono } from "hono";
import { beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../_logic/tasks/mutations";
import { createTimeEntry } from "../_logic/time-entries/mutations";
import { errorHandler } from "../middleware/error";

import timeEntries from "./time-entries";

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
  app.route("/", timeEntries);
  return app;
};

const jsonRequest = (body: unknown, method = "POST") => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const entryBody = (taskId: string, overrides: Record<string, unknown> = {}) => ({
  taskId,
  startedAt: "2026-06-01T10:00:00.000Z",
  endedAt: "2026-06-01T10:25:00.000Z",
  durationMinutes: 25,
  sessionType: "pomodoro",
  ...overrides,
});

describe("time-entries routes", () => {
  let ctx: TestDb;
  let appA: Hono<AppEnv>;
  let appB: Hono<AppEnv>;
  let taskA: { id: string };

  beforeEach(async () => {
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    await ctx.seedUser("user-b");
    appA = buildApp(ctx.db, "user-a");
    appB = buildApp(ctx.db, "user-b");
    taskA = await createTask(ctx.db, "user-a", { title: "A のタスク" });
  });

  describe("GET /", () => {
    it("本人のエントリだけを { data } で返す", async () => {
      const taskB = await createTask(ctx.db, "user-b", { title: "B" });
      await createTimeEntry(ctx.db, "user-a", {
        taskId: taskA.id,
        startedAt: "2026-06-01T10:00:00.000Z",
        endedAt: "2026-06-01T10:25:00.000Z",
        durationMinutes: 25,
        sessionType: "pomodoro",
      });
      await createTimeEntry(ctx.db, "user-b", {
        taskId: taskB.id,
        startedAt: "2026-06-01T11:00:00.000Z",
        endedAt: "2026-06-01T11:25:00.000Z",
        durationMinutes: 25,
        sessionType: "pomodoro",
      });

      const res = await appA.request("/");
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { taskId: string }[] };
      expect(json.data).toHaveLength(1);
      expect(json.data[0]?.taskId).toBe(taskA.id);
    });

    it("completed クエリで絞り込む", async () => {
      await createTimeEntry(ctx.db, "user-a", {
        taskId: taskA.id,
        startedAt: "2026-06-01T10:00:00.000Z",
        endedAt: "2026-06-01T10:25:00.000Z",
        durationMinutes: 25,
        sessionType: "pomodoro",
        completed: false,
      });

      const res = await appA.request("/?completed=false");
      const json = (await res.json()) as { data: { completed: boolean }[] };
      expect(json.data).toHaveLength(1);
      expect(json.data[0]?.completed).toBe(false);
    });

    it("不正な sessionType クエリは 422", async () => {
      const res = await appA.request("/?sessionType=invalid");
      expect(res.status).toBe(422);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("validation_error");
    });
  });

  describe("POST /", () => {
    it("新規作成は 201 と { data } を返す", async () => {
      const res = await appA.request("/", jsonRequest(entryBody(taskA.id)));
      expect(res.status).toBe(201);
      const json = (await res.json()) as { data: { taskId: string; userId: string } };
      expect(json.data.taskId).toBe(taskA.id);
      expect(json.data.userId).toBe("user-a");
    });

    it("同一キーの再送は 200（冪等）で同じエントリを返す", async () => {
      const first = await appA.request("/", jsonRequest(entryBody(taskA.id)));
      expect(first.status).toBe(201);
      const firstJson = (await first.json()) as { data: { id: string } };

      const second = await appA.request("/", jsonRequest(entryBody(taskA.id)));
      expect(second.status).toBe(200);
      const secondJson = (await second.json()) as { data: { id: string } };
      expect(secondJson.data.id).toBe(firstJson.data.id);
    });

    it("startedAt が endedAt 以降なら 422", async () => {
      const res = await appA.request(
        "/",
        jsonRequest(
          entryBody(taskA.id, {
            startedAt: "2026-06-01T10:25:00.000Z",
            endedAt: "2026-06-01T10:00:00.000Z",
          }),
        ),
      );
      expect(res.status).toBe(422);
    });

    it("durationMinutes が無いと 422", async () => {
      const res = await appA.request(
        "/",
        jsonRequest({
          taskId: taskA.id,
          startedAt: "2026-06-01T10:00:00.000Z",
          endedAt: "2026-06-01T10:25:00.000Z",
          sessionType: "pomodoro",
        }),
      );
      expect(res.status).toBe(422);
    });

    it("他ユーザーのタスクを指定すると 404", async () => {
      const taskB = await createTask(ctx.db, "user-b", { title: "B のタスク" });
      const res = await appA.request("/", jsonRequest(entryBody(taskB.id)));
      expect(res.status).toBe(404);
      const json = (await res.json()) as { error: { code: string } };
      expect(json.error.code).toBe("not_found");
    });
  });

  describe("PATCH /:id", () => {
    it("本人のエントリの集中度を更新できる", async () => {
      const { entry } = await createTimeEntry(ctx.db, "user-a", {
        taskId: taskA.id,
        startedAt: "2026-06-01T10:00:00.000Z",
        endedAt: "2026-06-01T10:25:00.000Z",
        durationMinutes: 25,
        sessionType: "pomodoro",
      });

      const res = await appA.request(`/${entry.id}`, jsonRequest({ focusLevel: "high" }, "PATCH"));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { data: { focusLevel: string } };
      expect(json.data.focusLevel).toBe("high");
    });

    it("他ユーザーのエントリは更新できず 404", async () => {
      const { entry } = await createTimeEntry(ctx.db, "user-a", {
        taskId: taskA.id,
        startedAt: "2026-06-01T10:00:00.000Z",
        endedAt: "2026-06-01T10:25:00.000Z",
        durationMinutes: 25,
        sessionType: "pomodoro",
      });

      const res = await appB.request(`/${entry.id}`, jsonRequest({ focusLevel: "low" }, "PATCH"));
      expect(res.status).toBe(404);
    });

    it("不正な focusLevel は 422", async () => {
      const { entry } = await createTimeEntry(ctx.db, "user-a", {
        taskId: taskA.id,
        startedAt: "2026-06-01T10:00:00.000Z",
        endedAt: "2026-06-01T10:25:00.000Z",
        durationMinutes: 25,
        sessionType: "pomodoro",
      });

      const res = await appA.request(`/${entry.id}`, jsonRequest({ focusLevel: "bad" }, "PATCH"));
      expect(res.status).toBe(422);
    });
  });
});
