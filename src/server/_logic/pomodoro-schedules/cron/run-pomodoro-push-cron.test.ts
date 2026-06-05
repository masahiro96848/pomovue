import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fcmTokens, pomodoroSchedules, timeEntries } from "@external/db/drizzle";

import { createTestDb } from "@/test/utils/create-test-db";

import { createTask } from "../../tasks/mutations";

import type { TestDb } from "@/test/utils/create-test-db";
import type { AppEnv } from "@server/types";

const mocks = vi.hoisted(() => ({
  createDb: vi.fn(),
  getFcmAccessToken: vi.fn(),
  sendFcm: vi.fn(),
}));

vi.mock("@server/lib/create-db", () => ({
  createDb: (...args: unknown[]) => mocks.createDb(...args),
}));

vi.mock("@server/lib/fcm", async (importActual) => {
  const actual = await importActual<typeof import("@server/lib/fcm")>();
  return {
    ...actual,
    getFcmAccessToken: (...args: unknown[]) => mocks.getFcmAccessToken(...args),
    sendFcm: (...args: unknown[]) => mocks.sendFcm(...args),
  };
});

// モック設定後に import する
import { runPomodoroPushCron } from "./run-pomodoro-push-cron";

const fcmEnv = {
  TURSO_DATABASE_URL: ":memory:",
  FIREBASE_PROJECT_ID: "proj-1",
  FIREBASE_CLIENT_EMAIL: "fcm@proj-1.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\nx\n-----END PRIVATE KEY-----\n",
} as AppEnv["Bindings"];

describe("runPomodoroPushCron", () => {
  let ctx: TestDb;
  let taskId: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    // cron は内部で new Date() を使うため、判定基準時刻を固定する
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-06-05T10:30:00.000Z"));
    ctx = await createTestDb();
    await ctx.seedUser("user-a");
    const task = await createTask(ctx.db, "user-a", { title: "集中タスク" });
    taskId = task.id;

    mocks.createDb.mockReturnValue(ctx.db);
    mocks.getFcmAccessToken.mockResolvedValue("access-1");
    mocks.sendFcm.mockResolvedValue({ ok: true, unregistered: false });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const insertToken = async (token: string): Promise<string> => {
    const [row] = await ctx.db.insert(fcmTokens).values({ userId: "user-a", token }).returning();
    return row!.id;
  };

  const insertDueSchedule = async (
    fcmTokenId: string | null,
    notifyAt = "2026-06-05T10:25:00.000Z",
  ): Promise<string> => {
    const [row] = await ctx.db
      .insert(pomodoroSchedules)
      .values({
        userId: "user-a",
        taskId,
        notifyAt: new Date(notifyAt),
        sessionStart: new Date("2026-06-05T10:00:00.000Z"),
        notified: false,
        fcmTokenId,
      })
      .returning();
    return row!.id;
  };

  const notifiedOf = async (id: string): Promise<boolean | undefined> => {
    const [row] = await ctx.db.select().from(pomodoroSchedules).where(eq(pomodoroSchedules.id, id));
    return row?.notified;
  };

  const timeEntriesForTask = async () =>
    ctx.db.select().from(timeEntries).where(eq(timeEntries.taskId, taskId));

  it("開始デバイスへ送信し notified=true にする", async () => {
    const tokenId = await insertToken("device-1");
    const id = await insertDueSchedule(tokenId);

    await runPomodoroPushCron(fcmEnv);

    expect(mocks.sendFcm).toHaveBeenCalledTimes(1);
    const [accessToken, projectId, token, payload] = mocks.sendFcm.mock.calls[0] as [
      string,
      string,
      string,
      { title: string; taskId: string; sessionStart: string; entryId: string },
    ];
    expect(accessToken).toBe("access-1");
    expect(projectId).toBe("proj-1");
    expect(token).toBe("device-1");
    expect(payload.taskId).toBe(taskId);
    expect(payload.sessionStart).toBe("2026-06-05T10:00:00.000Z");

    // TimeEntry がサーバ側で記録され、その id が payload に載る
    const entries = await timeEntriesForTask();
    expect(entries).toHaveLength(1);
    expect(payload.entryId).toBe(entries[0]!.id);
    expect(entries[0]!.sessionType).toBe("pomodoro");
    expect(entries[0]!.durationMinutes).toBe(25);
    expect(entries[0]!.completed).toBe(true);

    expect(await notifiedOf(id)).toBe(true);
  });

  it("送信可否によらず TimeEntry を冪等に記録する（2 回起動でも 1 件）", async () => {
    const tokenId = await insertToken("device-1");
    await insertDueSchedule(tokenId);

    await runPomodoroPushCron(fcmEnv);
    // notified が立つので 2 回目は due に含まれないが、念のため冪等性も担保する
    await runPomodoroPushCron(fcmEnv);

    expect(await timeEntriesForTask()).toHaveLength(1);
  });

  it("開始デバイス以外には送らない", async () => {
    const startId = await insertToken("device-1");
    await insertToken("device-2"); // 別デバイス（送信対象外）
    await insertDueSchedule(startId);

    await runPomodoroPushCron(fcmEnv);

    expect(mocks.sendFcm).toHaveBeenCalledTimes(1);
    expect(mocks.sendFcm.mock.calls[0]?.[2]).toBe("device-1");
  });

  it("fcmTokenId が null なら送らず notified だけ立てる（TimeEntry は記録する）", async () => {
    await insertToken("device-1"); // トークンはあるが schedule に紐付けない
    const id = await insertDueSchedule(null);

    await runPomodoroPushCron(fcmEnv);

    expect(mocks.sendFcm).not.toHaveBeenCalled();
    expect(await timeEntriesForTask()).toHaveLength(1);
    expect(await notifiedOf(id)).toBe(true);
  });

  it("notify_at が未来なら送らず access_token も取得しない", async () => {
    const tokenId = await insertToken("device-1");
    const id = await insertDueSchedule(tokenId, "2026-06-05T23:59:00.000Z");

    await runPomodoroPushCron(fcmEnv);

    expect(mocks.getFcmAccessToken).not.toHaveBeenCalled();
    expect(mocks.sendFcm).not.toHaveBeenCalled();
    expect(await notifiedOf(id)).toBe(false);
  });

  it("失効トークン（unregistered）は削除し、notified は立てる", async () => {
    const tokenId = await insertToken("stale-token");
    const id = await insertDueSchedule(tokenId);
    mocks.sendFcm.mockResolvedValue({ ok: false, unregistered: true });

    await runPomodoroPushCron(fcmEnv);

    const remaining = await ctx.db.select().from(fcmTokens).where(eq(fcmTokens.userId, "user-a"));
    expect(remaining).toHaveLength(0);
    expect(await notifiedOf(id)).toBe(true);
  });

  it("Firebase 認証情報が未設定なら何もしない（DB も作らない）", async () => {
    await runPomodoroPushCron({ TURSO_DATABASE_URL: ":memory:" } as AppEnv["Bindings"]);

    expect(mocks.createDb).not.toHaveBeenCalled();
    expect(mocks.getFcmAccessToken).not.toHaveBeenCalled();
    expect(mocks.sendFcm).not.toHaveBeenCalled();
  });
});
