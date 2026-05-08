"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

import { showErrorToast } from "@lib/api-client";

import { useGoogleAuth } from "../../hooks/mutation/useGoogleAuth";
import { useSignup } from "../../hooks/mutation/useSignup";
import { SignupFormPresenter } from "./SignupFormPresenter";

import type { SignupFormData } from "@external/dto/auth/auth.dto";

type Props = {
  oauthError?: boolean | undefined;
};

export const SignupFormContainer = ({ oauthError }: Props) => {
  const router = useRouter();
  const { execute: signup } = useSignup();
  const { execute: googleAuth } = useGoogleAuth();

  useEffect(() => {
    if (oauthError) {
      toast.error("Google ログインに失敗しました。もう一度お試しください。");
    }
  }, [oauthError]);

  const handleSubmit = async (data: SignupFormData) => {
    try {
      await signup({ email: data.email, password: data.password });
      toast.success("アカウントを作成しました");
      router.push("/tasks");
      router.refresh();
    } catch (e: unknown) {
      showErrorToast(e, "登録に失敗しました");
    }
  };

  const handleGoogleAuth = () => {
    googleAuth().catch(() => {
      toast.error("Google ログインの開始に失敗しました");
    });
  };

  return <SignupFormPresenter onSubmit={handleSubmit} onGoogleAuth={handleGoogleAuth} />;
};
