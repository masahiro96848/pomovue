"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { z } from "zod";

import { signup } from "@/features/auth/api";
import { useAuth } from "@/hooks/useAuth";

const signupSchema = z
  .object({
    email: z.string().email("メールアドレスの形式が正しくありません"),
    password: z.string().min(8, "パスワードは8文字以上で入力してください"),
    passwordConfirmation: z
      .string()
      .min(1, "パスワード（確認）を入力してください"),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "パスワードが一致しません",
    path: ["passwordConfirmation"],
  });

export type SignupFormData = z.infer<typeof signupSchema>;

export const useSignup = () => {
  const router = useRouter();
  const { setUser } = useAuth();

  const form = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data: SignupFormData) => {
    try {
      const res = await signup(data);
      setUser(res.user);
      toast.success("アカウントを作成しました");
      router.push("/dashboard");
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "登録に失敗しました";
      toast.error(message);
    }
  };

  return { form, onSubmit };
};
