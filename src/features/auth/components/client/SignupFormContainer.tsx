"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { showErrorToast } from "@lib/api-client";

import { SignupFormPresenter } from "./SignupFormPresenter";
import { useSignup } from "../../hooks/mutation/useSignup";

import type { SignupFormData } from "@external/dto/auth/auth.dto";

export function SignupFormContainer() {
  const router = useRouter();
  const { execute: signup } = useSignup();

  const handleSubmit = async (data: SignupFormData) => {
    try {
      await signup({ email: data.email, password: data.password });
      toast.success("アカウントを作成しました");
      router.push("/dashboard");
      router.refresh();
    } catch (e: unknown) {
      showErrorToast(e, "登録に失敗しました");
    }
  };

  return <SignupFormPresenter onSubmit={handleSubmit} />;
}
