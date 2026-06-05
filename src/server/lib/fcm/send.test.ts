import { afterEach, describe, expect, it, vi } from "vitest";

import { sendFcm } from "./send";

import type { FcmPushPayload } from "./types";

const PROJECT_ID = "pomovue-test";
const ACCESS_TOKEN = "access-1";
const TOKEN = "device-token-1";

const payload: FcmPushPayload = {
  title: "ポモドーロ完了",
  body: "25分の作業が完了しました",
  taskId: "task-1",
  sessionStart: "2026-06-05T10:00:00.000Z",
  entryId: "entry-1",
};

const mockFetch = (ok: boolean, status: number) => vi.fn().mockResolvedValue({ ok, status });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sendFcm", () => {
  it("200 のとき ok=true / unregistered=false を返し、正しい URL・ヘッダ・body で送る", async () => {
    const fetchMock = mockFetch(true, 200);
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendFcm(ACCESS_TOKEN, PROJECT_ID, TOKEN, payload);

    expect(result).toEqual({ ok: true, unregistered: false });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`);
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${ACCESS_TOKEN}`);

    const sent = JSON.parse(init.body as string) as {
      message: { token: string; data: Record<string, string> };
    };
    expect(sent.message.token).toBe(TOKEN);
    expect(sent.message.data).toEqual({
      title: payload.title,
      body: payload.body,
      taskId: payload.taskId,
      sessionStart: payload.sessionStart,
      entryId: payload.entryId,
    });
  });

  it("entryId 未指定なら data に entryId を含めない", async () => {
    const fetchMock = mockFetch(true, 200);
    vi.stubGlobal("fetch", fetchMock);

    const { entryId: _omit, ...withoutEntry } = payload;
    await sendFcm(ACCESS_TOKEN, PROJECT_ID, TOKEN, withoutEntry);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const sent = JSON.parse(init.body as string) as { message: { data: Record<string, string> } };
    expect(sent.message.data).not.toHaveProperty("entryId");
  });

  it("404 のとき unregistered=true（失効トークン）", async () => {
    vi.stubGlobal("fetch", mockFetch(false, 404));
    const result = await sendFcm(ACCESS_TOKEN, PROJECT_ID, TOKEN, payload);
    expect(result).toEqual({ ok: false, unregistered: true });
  });

  it("410 のとき unregistered=true（失効トークン）", async () => {
    vi.stubGlobal("fetch", mockFetch(false, 410));
    const result = await sendFcm(ACCESS_TOKEN, PROJECT_ID, TOKEN, payload);
    expect(result).toEqual({ ok: false, unregistered: true });
  });

  it("500 のとき ok=false / unregistered=false（失効ではない一時失敗）", async () => {
    vi.stubGlobal("fetch", mockFetch(false, 500));
    const result = await sendFcm(ACCESS_TOKEN, PROJECT_ID, TOKEN, payload);
    expect(result).toEqual({ ok: false, unregistered: false });
  });
});
