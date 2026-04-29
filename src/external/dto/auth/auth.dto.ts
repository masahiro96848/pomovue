import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("メールアドレスの形式が正しくありません"),
  password: z.string().min(8, "パスワードは8文字以上で入力してください"),
});

export type LoginFormData = z.infer<typeof loginSchema>;

// クライアント側フォームバリデーション用（passwordConfirmation 含む）
export const signupFormSchema = z
  .object({
    email: z.string().email("メールアドレスの形式が正しくありません"),
    password: z.string().min(8, "パスワードは8文字以上で入力してください"),
    passwordConfirmation: z.string().min(1, "パスワード（確認）を入力してください"),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "パスワードが一致しません",
    path: ["passwordConfirmation"],
  });

export type SignupFormData = z.infer<typeof signupFormSchema>;

// API Route のリクエストバリデーション用
export const signupRequestSchema = z.object({
  email: z.string().email("メールアドレスの形式が正しくありません"),
  password: z.string().min(8, "パスワードは8文字以上で入力してください"),
});

export type SignupRequestData = z.infer<typeof signupRequestSchema>;
