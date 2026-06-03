import { describe, expect, it } from "vitest";

import { getUserDisplayName, getUserInitial } from "./user";

import type { AppUser } from "@external/auth/session";

const userWith = (name: string): AppUser => ({ id: "u1", email: "a@b.c", name }) as never;

describe("getUserDisplayName", () => {
  it("null は空文字を返す", () => {
    expect(getUserDisplayName(null)).toBe("");
  });

  it("name があればそのまま返す", () => {
    expect(getUserDisplayName(userWith("田中太郎"))).toBe("田中太郎");
  });

  it("name が空白のみなら「ゲスト」を返す", () => {
    expect(getUserDisplayName(userWith("   "))).toBe("ゲスト");
  });
});

describe("getUserInitial", () => {
  it("null は 'U' を返す", () => {
    expect(getUserInitial(null)).toBe("U");
  });

  it("name の先頭文字を大文字で返す", () => {
    expect(getUserInitial(userWith("alice"))).toBe("A");
  });

  it("name が空白のみなら「ゲ」を返す", () => {
    expect(getUserInitial(userWith("  "))).toBe("ゲ");
  });
});
