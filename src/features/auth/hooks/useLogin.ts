"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { login } from "@/features/auth/api";
import { loginSchema } from "@/schemas/auth";

import type { LoginFormData } from "@/schemas/auth";

export const useLogin = () => {
  const router = useRouter();

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data);
      toast.success("ログインしました");
      router.push("/dashboard");
      router.refresh();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "ログインに失敗しました";
      toast.error(message);
    }
  };

  return { form, onSubmit };
};
