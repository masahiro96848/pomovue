import { valibotResolver } from "@hookform/resolvers/valibot";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { signUp } from "@external/auth/client";

import { useGoogleSignIn } from "../shared/useGoogleSignIn";

import { SignupPresenter } from "./presenter";
import { signupSchema } from "./schema";

import type { SignupFormData } from "./schema";

export const SignupPage = () => {
  const navigate = useNavigate();
  const { isGoogleLoading, handleGoogleSignIn } = useGoogleSignIn({
    successMessage: "アカウントを作成しました",
    errorMessage: "Google での登録に失敗しました",
  });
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
