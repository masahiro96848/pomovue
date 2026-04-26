"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { loginSchema } from "@external/dto/auth/auth.dto";

import { login } from "@features/auth/api";

import { showErrorToast } from "@lib/api-client";

import type { LoginFormData } from "@external/dto/auth/auth.dto";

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
      showErrorToast(e, "ログインに失敗しました");
    }
  };

  return { form, onSubmit };
};
