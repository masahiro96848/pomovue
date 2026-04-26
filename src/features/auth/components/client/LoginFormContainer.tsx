"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { showErrorToast } from "@lib/api-client";

import { LoginFormPresenter } from "./LoginFormPresenter";
import { useLogin } from "../../hooks/mutation/useLogin";

import type { LoginFormData } from "@external/dto/auth/auth.dto";

export function LoginFormContainer() {
  const router = useRouter();
  const { execute: login } = useLogin();

  const handleSubmit = async (data: LoginFormData) => {
    try {
      await login(data);
      toast.success("ログインしました");
      router.push("/dashboard");
      router.refresh();
    } catch (e: unknown) {
      showErrorToast(e, "ログインに失敗しました");
    }
  };

  return <LoginFormPresenter onSubmit={handleSubmit} />;
}
