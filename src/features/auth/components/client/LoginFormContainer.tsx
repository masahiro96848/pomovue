"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

import { showErrorToast } from "@lib/api-client";

import { useGoogleAuth } from "../../hooks/mutation/useGoogleAuth";
import { useLogin } from "../../hooks/mutation/useLogin";
import { LoginFormPresenter } from "./LoginFormPresenter";

import type { LoginFormData } from "@external/dto/auth/auth.dto";

type Props = {
  oauthError?: boolean | undefined;
};

export const LoginFormContainer = ({ oauthError }: Props) => {
  const router = useRouter();
  const { execute: login } = useLogin();
  const { execute: googleAuth } = useGoogleAuth();

  useEffect(() => {
    if (oauthError) {
      toast.error("Google ログインに失敗しました。もう一度お試しください。");
    }
  }, [oauthError]);

  const handleSubmit = async (data: LoginFormData) => {
    try {
      await login(data);
      toast.success("ログインしました");
      router.push("/tasks");
      router.refresh();
    } catch (e: unknown) {
      showErrorToast(e, "ログインに失敗しました");
    }
  };

  const handleGoogleAuth = () => {
    googleAuth().catch(() => {
      toast.error("Google ログインの開始に失敗しました");
    });
  };

  return <LoginFormPresenter onSubmit={handleSubmit} onGoogleAuth={handleGoogleAuth} />;
};
