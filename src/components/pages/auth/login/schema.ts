import * as v from "valibot";

export const loginSchema = v.object({
  email: v.pipe(v.string(), v.email("メールアドレスの形式が正しくありません")),
  password: v.pipe(v.string(), v.minLength(8, "パスワードは8文字以上で入力してください")),
});

export type LoginFormData = v.InferOutput<typeof loginSchema>;
