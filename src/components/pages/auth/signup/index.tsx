import { valibotResolver } from "@hookform/resolvers/valibot";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { signIn, signUp } from "@external/auth/client";

import { SignupPresenter } from "./presenter";
import { signupSchema } from "./schema";

import type { SignupFormData } from "./schema";

export const SignupPage = () => {
  const navigate = useNavigate();
  const [isGoogleLoading, setIsGoogleLoading] = useState<boolean>(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormData>({
    resolver: valibotResolver(signupSchema),
    mode: "onChange",
  });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    const { error } = await signUp.email({ name, email, password });
    if (error) {
      const message =
        error.status === 422
          ? "このメールアドレスは既に登録されています"
          : "アカウントの作成に失敗しました";
      toast.error(message);
      return;
    }
    toast.success("アカウントを作成しました");
    navigate("/onboarding");
  });

  // Google は新規/既存を区別しないため signIn.social を使う。
  // 新規ユーザーは /tasks 着地後に authedLoader が /onboarding へ振り分ける。
  const handleGoogleSignIn = async (): Promise<void> => {
    setIsGoogleLoading(true);
    const { error } = await signIn.social({ provider: "google", callbackURL: "/tasks" });
    if (error) {
      toast.error("Google での登録に失敗しました");
      setIsGoogleLoading(false);
    }
  };

  return (
    <SignupPresenter
      register={register}
      errors={errors}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      isGoogleLoading={isGoogleLoading}
      onGoogleSignIn={handleGoogleSignIn}
    />
  );
};
