"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { login } from "@/features/auth/api";
import { useAuth } from "@/hooks/useAuth";
import { loginSchema, type LoginFormData } from "@/schemas/auth";

export const useLogin = () => {
  const router = useRouter();
  const { setUser } = useAuth();

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      const res = await login(data);
      setUser(res.user);
      toast.success("ログインしました");
      router.push("/dashboard");
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "ログインに失敗しました";
      toast.error(message);
    }
  };

  return { form, onSubmit };
};
