import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { throwApiError } from "@lib/api-client";

import type { UpdateTimeEntryInput } from "@external/dto/time-entry/time-entry.dto";

import { updateTimeEntryMutation } from "./updateTimeEntryMutation";

vi.mock("@lib/api-client", () => ({
  throwApiError: vi.fn(),
}));

const testId = "550e8400-e29b-41d4-a716-446655440000";
const validInput: UpdateTimeEntryInput = { focusLevel: "high" };

describe("updateTimeEntryMutation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("正常時に PATCH を呼び出す", async () => {
    vi.mocked(global.fetch).mockResolvedValue({ ok: true } as Response);

    const result = await updateTimeEntryMutation(testId, validInput);

    expect(result).toBeUndefined();
    expect(global.fetch).toHaveBeenCalledWith(
      `/api/time-entries/${testId}`,
      expect.objectContaining({ method: "PATCH" }),
    );
  });

  it("レスポンスが ok でない場合 throwApiError が呼ばれる", async () => {
    const errorResponse = { ok: false, status: 500 } as Response;
    vi.mocked(global.fetch).mockResolvedValue(errorResponse);

    await updateTimeEntryMutation(testId, validInput);

    expect(throwApiError).toHaveBeenCalledWith(errorResponse, "記録の更新に失敗しました");
  });

  it("URL に正しい ID が含まれる", async () => {
    vi.mocked(global.fetch).mockResolvedValue({ ok: true } as Response);

    await updateTimeEntryMutation(testId, validInput);

    expect(global.fetch).toHaveBeenCalledWith(
      `/api/time-entries/${testId}`,
      expect.objectContaining({
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validInput),
      }),
    );
  });
});
