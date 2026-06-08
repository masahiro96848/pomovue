import * as v from "valibot";
import { describe, expect, it } from "vitest";

import { loginSchema } from "./schema";

describe("loginSchema", () => {
  it("正しいメール・パスワードを受理する", () => {
    const result = v.safeParse(loginSchema, { email: "a@b.com", password: "password1" });
    expect(result.success).toBe(true);
  });

  it("メール形式が不正なら失敗する", () => {
    const result = v.safeParse(loginSchema, { email: "invalid", password: "password1" });
    expect(result.success).toBe(false);
    expect(result.issues?.[0]?.message).toBe("メールアドレスの形式が正しくありません");
  });

  it("パスワードが8文字未満なら失敗する", () => {
    const result = v.safeParse(loginSchema, { email: "a@b.com", password: "short" });
    expect(result.success).toBe(false);
    expect(result.issues?.[0]?.message).toBe("パスワードは8文字以上で入力してください");
  });
});
