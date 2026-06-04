import { describe, expect, it, vi } from "vitest";

import { fetchSession } from "./session";

vi.mock("./client", () => ({
  authClient: {
    getSession: vi.fn(),
  },
}));

import { authClient } from "./client";

describe("fetchSession", () => {
  it("認証済みならセッションを返す", async () => {
    const session = {
      user: { id: "u1", email: "a@b.c", onboardedAt: "2026-06-01T00:00:00.000Z" },
      session: { id: "s1" },
    };
    vi.mocked(authClient.getSession).mockResolvedValue({ data: session, error: null } as never);

    expect(await fetchSession()).toEqual(session);
  });

  it("未認証なら null を返す", async () => {
    vi.mocked(authClient.getSession).mockResolvedValue({ data: null, error: null } as never);

    expect(await fetchSession()).toBeNull();
  });
});
