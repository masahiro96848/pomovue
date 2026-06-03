import { valibotResolver } from "@hookform/resolvers/valibot";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { signIn } from "@external/auth/client";

import { LoginPresenter } from "./presenter";
import { loginSchema } from "./schema";

import type { LoginFormData } from "./schema";

export const LoginPage = () => {
  const navigate = useNavigate();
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

  return (
    <LoginPresenter
      register={register}
      errors={errors}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
    />
  );
};
