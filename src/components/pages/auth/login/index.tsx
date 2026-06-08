import { valibotResolver } from "@hookform/resolvers/valibot";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { signIn } from "@external/auth/client";

import { LoginPresenter } from "./presenter";
import { loginSchema } from "./schema";

import type { LoginFormData } from "./schema";

export const LoginPage = () => {
  const navigate = useNavigate();
  const [isGoogleLoading, setIsGoogleLoading] = useState<boolean>(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: valibotResolver(loginSchema),
    mode: "onChange",
  });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    const { error } = await signIn.email({ email, password });
    if (error) {
      toast.error("メールアドレスまたはパスワードが正しくありません");
      return;
    }
    toast.success("ログインしました");
    navigate("/tasks");
  });

  // 成功時は Google へ遷移するため後続処理は不要。失敗時のみ解除して通知する。
  // 新規ユーザーは /tasks 着地後に authedLoader が /onboarding へ振り分ける。
  const handleGoogleSignIn = async (): Promise<void> => {
    setIsGoogleLoading(true);
    const { error } = await signIn.social({ provider: "google", callbackURL: "/tasks" });
    if (error) {
      toast.error("Google ログインに失敗しました");
      setIsGoogleLoading(false);
    }
  };

  return (
    <LoginPresenter
      register={register}
      errors={errors}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      isGoogleLoading={isGoogleLoading}
      onGoogleSignIn={handleGoogleSignIn}
    />
  );
};
