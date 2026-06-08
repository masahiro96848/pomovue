import * as v from "valibot";

export const signupSchema = v.pipe(
  v.object({
    name: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "お名前を入力してください"),
      v.maxLength(50, "50文字以内で入力してください"),
    ),
    email: v.pipe(v.string(), v.email("メールアドレスの形式が正しくありません")),
    password: v.pipe(v.string(), v.minLength(8, "パスワードは8文字以上で入力してください")),
    passwordConfirmation: v.pipe(
      v.string(),
      v.minLength(1, "パスワード（確認）を入力してください"),
    ),
  }),
  v.forward(
    v.check((input) => input.password === input.passwordConfirmation, "パスワードが一致しません"),
    ["passwordConfirmation"],
  ),
);

export type SignupFormData = v.InferOutput<typeof signupSchema>;
