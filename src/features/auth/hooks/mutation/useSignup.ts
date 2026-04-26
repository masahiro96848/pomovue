"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { signupSchema } from "@external/dto/auth/auth.dto";

import { signup } from "@features/auth/api";

import { showErrorToast } from "@lib/api-client";

import type { SignupFormData } from "@external/dto/auth/auth.dto";

export const useSignup = () => {
  const router = useRouter();

  const form = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data: SignupFormData) => {
    try {
      await signup(data);
      toast.success("アカウントを作成しました");
      router.push("/dashboard");
      router.refresh();
    } catch (e: unknown) {
      showErrorToast(e, "登録に失敗しました");
    }
  };

  return { form, onSubmit };
};
