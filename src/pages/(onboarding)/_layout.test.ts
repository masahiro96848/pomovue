import { describe, expect, it, vi } from "vitest";

import { onboardingLoader } from "./_layout";

vi.mock("@external/auth/session", () => ({ fetchSession: vi.fn() }));

import { fetchSession } from "@external/auth/session";

const sessionWith = (onboardedAt: string | null) =>
  ({ user: { id: "u1", email: "a@b.c", onboardedAt }, session: {} }) as never;

describe("onboardingLoader", () => {
  it("未認証なら /login へリダイレクトする", async () => {
    vi.mocked(fetchSession).mockResolvedValue(null);

    const res = (await onboardingLoader().catch((e) => e)) as Response;

    expect(res.headers.get("Location")).toBe("/login");
  });

  it("オンボーディング済みなら /tasks へリダイレクトする", async () => {
    vi.mocked(fetchSession).mockResolvedValue(sessionWith("2026-06-01T00:00:00.000Z"));

    const res = (await onboardingLoader().catch((e) => e)) as Response;

    expect(res.headers.get("Location")).toBe("/tasks");
  });

  // 画面（#435）未実装のため、未オンボーディングでも /tasks へ一時リダイレクトする。
  it("未オンボーディングでも /tasks へリダイレクトする", async () => {
    vi.mocked(fetchSession).mockResolvedValue(sessionWith(null));

    const res = (await onboardingLoader().catch((e) => e)) as Response;

    expect(res.headers.get("Location")).toBe("/tasks");
  });
});
