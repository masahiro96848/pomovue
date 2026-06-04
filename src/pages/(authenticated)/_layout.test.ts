import { describe, expect, it, vi } from "vitest";

import { authedLoader } from "./_layout";

vi.mock("@external/auth/session", () => ({ fetchSession: vi.fn() }));

import { fetchSession } from "@external/auth/session";

const sessionWith = (onboardedAt: string | null) =>
  ({ user: { id: "u1", email: "a@b.c", onboardedAt }, session: { id: "s1" } }) as never;

describe("authedLoader", () => {
  it("未認証なら /login へリダイレクトする", async () => {
    vi.mocked(fetchSession).mockResolvedValue(null);

    const res = (await authedLoader().catch((e) => e)) as Response;

    expect(res).toBeInstanceOf(Response);
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("/login");
  });

  it("未オンボーディングなら /onboarding へリダイレクトする", async () => {
    vi.mocked(fetchSession).mockResolvedValue(sessionWith(null));

    const res = (await authedLoader().catch((e) => e)) as Response;

    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("/onboarding");
  });

  it("認証済み・オンボ済みなら通過する（null）", async () => {
    vi.mocked(fetchSession).mockResolvedValue(sessionWith("2026-06-01T00:00:00.000Z"));

    expect(await authedLoader()).toBeNull();
  });
});
