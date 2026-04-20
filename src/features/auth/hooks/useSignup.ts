"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { signup } from "@/features/auth/api";
import { useAuth } from "@/hooks/useAuth";
import { signupSchema, type SignupFormData } from "@/schemas/auth";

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
