import * as v from "valibot";
import { describe, expect, it } from "vitest";

import { signupSchema } from "./schema";

const validInput = {
  name: "田中太郎",
  email: "a@b.com",
  password: "password1",
  passwordConfirmation: "password1",
};

describe("signupSchema", () => {
  it("正しい入力を受理する", () => {
    const result = v.safeParse(signupSchema, validInput);
    expect(result.success).toBe(true);
  });

  it("お名前が空なら失敗する", () => {
    const result = v.safeParse(signupSchema, { ...validInput, name: "   " });
    expect(result.success).toBe(false);
    expect(result.issues?.[0]?.message).toBe("お名前を入力してください");
  });

  it("メール形式が不正なら失敗する", () => {
    const result = v.safeParse(signupSchema, { ...validInput, email: "invalid" });
    expect(result.success).toBe(false);
    expect(result.issues?.[0]?.message).toBe("メールアドレスの形式が正しくありません");
  });

  it("パスワードが8文字未満なら失敗する", () => {
    const result = v.safeParse(signupSchema, {
      ...validInput,
      password: "short",
      passwordConfirmation: "short",
    });
    expect(result.success).toBe(false);
    expect(result.issues?.[0]?.message).toBe("パスワードは8文字以上で入力してください");
  });

  it("パスワードが一致しないと passwordConfirmation にエラーを出す", () => {
    const result = v.safeParse(signupSchema, {
      ...validInput,
      passwordConfirmation: "different1",
    });
    expect(result.success).toBe(false);
    expect(result.issues?.[0]?.message).toBe("パスワードが一致しません");
    expect(result.issues?.[0]?.path?.[0]?.key).toBe("passwordConfirmation");
  });
});
