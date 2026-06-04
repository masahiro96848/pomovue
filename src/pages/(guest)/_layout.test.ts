import { describe, expect, it, vi } from "vitest";

import { guestLoader } from "./_layout";

vi.mock("@external/auth/session", () => ({ fetchSession: vi.fn() }));

import { fetchSession } from "@external/auth/session";

describe("guestLoader", () => {
  it("認証済みなら /tasks へリダイレクトする", async () => {
    vi.mocked(fetchSession).mockResolvedValue({ user: { id: "u1" }, session: {} } as never);

    const res = (await guestLoader().catch((e) => e)) as Response;

    expect(res).toBeInstanceOf(Response);
    expect(res.headers.get("Location")).toBe("/tasks");
  });

  it("未認証なら通過する（null）", async () => {
    vi.mocked(fetchSession).mockResolvedValue(null);

    expect(await guestLoader()).toBeNull();
  });
});
