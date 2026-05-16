import { vi } from "vitest";

vi.mock("@external/client/supabase/server");
vi.mock("@lib/api-auth");

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    timeEntry: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import { prisma } from "@external/client/db/prisma";
import { requireAuth } from "@lib/api-auth";
import { AppError } from "@lib/errors";

import { createRequest } from "@test/utils/create-request";

import type { TimeEntry } from "@/generated/prisma/client";

import type { SupabaseClient, User } from "@supabase/supabase-js";

import { PATCH } from "./route";

const mockUser = { id: "user-123", email: "test@example.com" } as unknown as User;
const ENTRY_ID = "entry-456";

const mockExistingEntry: TimeEntry = {
  id: ENTRY_ID,
  userId: mockUser.id,
  taskId: "task-789",
  startedAt: new Date("2026-05-15T10:00:00.000Z"),
  endedAt: new Date("2026-05-15T10:25:00.000Z"),
  durationMinutes: 25,
  focusLevel: "medium",
  sessionType: "pomodoro",
  completed: true,
  interruptionReason: null,
  createdAt: new Date("2026-05-15T10:00:00.000Z"),
  updatedAt: new Date("2026-05-15T10:25:00.000Z"),
};

function createPatchRequest(body: Record<string, unknown>): Request {
  return createRequest({
    method: "PATCH",
    path: `/api/time-entries/${ENTRY_ID}`,
    body,
  });
}

function createRouteParams(): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id: ENTRY_ID }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue({
    user: mockUser,
    supabase: {} as unknown as SupabaseClient,
  });
  vi.mocked(prisma.timeEntry.findUnique).mockResolvedValue(mockExistingEntry);
  vi.mocked(prisma.timeEntry.update).mockResolvedValue(mockExistingEntry);
});

describe("PATCH /api/time-entries/[id]", () => {
  it("focusLevelを正常に更新し200を返す", async () => {
    const updatedEntry: TimeEntry = { ...mockExistingEntry, focusLevel: "high" };
    vi.mocked(prisma.timeEntry.update).mockResolvedValue(updatedEntry);

    const req = createPatchRequest({ focusLevel: "high" });
    const res = await PATCH(req, createRouteParams());

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.focusLevel).toBe("high");

    const updateCall = vi.mocked(prisma.timeEntry.update).mock.calls[0]![0]!;
    expect(updateCall.data).toEqual({ focusLevel: "high" });
  });

  it("バリデーションエラー時に422を返す", async () => {
    const req = createPatchRequest({ focusLevel: "invalid_level" });
    const res = await PATCH(req, createRouteParams());

    expect(res.status).toBe(422);
  });

  it("TimeEntryが存在しない場合404を返す", async () => {
    vi.mocked(prisma.timeEntry.findUnique).mockResolvedValue(null);

    const req = createPatchRequest({ focusLevel: "high" });
    const res = await PATCH(req, createRouteParams());

    expect(res.status).toBe(404);
  });

  it("認証エラー時にエラーレスポンスを返す", async () => {
    vi.mocked(requireAuth).mockRejectedValue(new AppError("unauthorized", "認証が必要です"));

    const req = createPatchRequest({ focusLevel: "high" });
    const res = await PATCH(req, createRouteParams());

    expect(res.status).toBe(401);
  });

  it("他ユーザーのTimeEntryを更新しようとすると404を返す", async () => {
    // findUnique は userId でフィルタするため、他ユーザーのエントリは見つからない
    vi.mocked(prisma.timeEntry.findUnique).mockResolvedValue(null);

    const req = createPatchRequest({ focusLevel: "high" });
    const res = await PATCH(req, createRouteParams());

    expect(res.status).toBe(404);
    expect(prisma.timeEntry.update).not.toHaveBeenCalled();
  });

  it("focusLevel を null に更新できる", async () => {
    const updatedEntry: TimeEntry = { ...mockExistingEntry, focusLevel: null };
    vi.mocked(prisma.timeEntry.update).mockResolvedValue(updatedEntry);

    const req = createPatchRequest({ focusLevel: null });
    const res = await PATCH(req, createRouteParams());

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.focusLevel).toBeNull();
  });
});
