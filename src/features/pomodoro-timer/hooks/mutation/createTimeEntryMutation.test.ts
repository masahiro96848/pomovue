import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { throwApiError } from "@lib/api-client";

import type { CreateTimeEntryInput } from "@external/dto/time-entry/time-entry.dto";

import { createTimeEntryMutation } from "./createTimeEntryMutation";

vi.mock("@lib/api-client", () => ({
  throwApiError: vi.fn(),
}));

const validInput: CreateTimeEntryInput = {
  taskId: "550e8400-e29b-41d4-a716-446655440000",
  startedAt: "2026-05-15T10:00:00.000Z",
  endedAt: "2026-05-15T10:25:00.000Z",
  durationMinutes: 25,
  focusLevel: "high",
  sessionType: "pomodoro",
  completed: true,
};

describe("createTimeEntryMutation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("正常時に POST を呼び出し、作成された ID を返す", async () => {
    const createdId = "new-entry-id-123";
    vi.mocked(global.fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ data: { id: createdId } }),
    } as Response);

    const result = await createTimeEntryMutation(validInput);

    expect(result).toBe(createdId);
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/time-entries",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("レスポンスが ok でない場合 throwApiError が呼ばれる", async () => {
    const errorResponse = { ok: false, status: 500 } as Response;
    vi.mocked(global.fetch).mockResolvedValue(errorResponse);
    vi.mocked(throwApiError).mockRejectedValue(new Error("API Error"));

    await expect(createTimeEntryMutation(validInput)).rejects.toThrow("API Error");

    expect(throwApiError).toHaveBeenCalledWith(errorResponse, "記録の作成に失敗しました");
  });

  it("中断時に completed: false と interruptionReason が送信される", async () => {
    const interruptedInput: CreateTimeEntryInput = {
      taskId: "550e8400-e29b-41d4-a716-446655440000",
      startedAt: "2026-05-15T10:00:00.000Z",
      endedAt: "2026-05-15T10:12:00.000Z",
      durationMinutes: 12,
      focusLevel: null,
      sessionType: "pomodoro",
      completed: false,
      interruptionReason: "external",
    };

    vi.mocked(global.fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ data: { id: "interrupted-entry-id" } }),
    } as Response);

    const result = await createTimeEntryMutation(interruptedInput);

    expect(result).toBe("interrupted-entry-id");
    const callBody = JSON.parse(
      vi.mocked(global.fetch).mock.calls[0]![1]!.body as string,
    ) as CreateTimeEntryInput;
    expect(callBody.completed).toBe(false);
    expect(callBody.interruptionReason).toBe("external");
    expect(callBody.focusLevel).toBeNull();
  });

  it.each<{ label: string; focusLevel: CreateTimeEntryInput["focusLevel"] }>([
    { label: "high", focusLevel: "high" },
    { label: "medium", focusLevel: "medium" },
    { label: "low", focusLevel: "low" },
    { label: "null（未回答）", focusLevel: null },
  ])("focusLevel が $label でも正常に作成できる", async ({ focusLevel }) => {
    const input: CreateTimeEntryInput = { ...validInput, focusLevel };

    vi.mocked(global.fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ data: { id: "entry-id" } }),
    } as Response);

    const result = await createTimeEntryMutation(input);

    expect(result).toBe("entry-id");
    const callBody = JSON.parse(
      vi.mocked(global.fetch).mock.calls[0]![1]!.body as string,
    ) as CreateTimeEntryInput;
    expect(callBody.focusLevel).toBe(focusLevel);
  });

  it("リクエストボディが正しい JSON で送信される", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ data: { id: "id" } }),
    } as Response);

    await createTimeEntryMutation(validInput);

    expect(global.fetch).toHaveBeenCalledWith(
      "/api/time-entries",
      expect.objectContaining({
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validInput),
      }),
    );
  });
});
