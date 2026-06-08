import { Link } from "react-router";

import { BrandLogo } from "@shared/components/shared/BrandLogo";
import { BrandPanel } from "@shared/components/shared/BrandPanel";
import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";

import { GoogleAuthButton } from "../shared/GoogleAuthButton";

import type { FormEventHandler } from "react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import type { LoginFormData } from "./schema";

type Props = {
  register: UseFormRegister<LoginFormData>;
  errors: FieldErrors<LoginFormData>;
  isSubmitting: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isGoogleLoading: boolean;
  onGoogleSignIn: () => void;
};

export const LoginPresenter = ({
  register,
  errors,
  isSubmitting,
  onSubmit,
  isGoogleLoading,
  onGoogleSignIn,
}: Props) => {
  return (
    <div className="flex min-h-dvh">
      <BrandPanel
        title={
          <>
            続けた分だけ、
            <br />
            育っていく。
          </>
        }
        subtitle={
          <>
            積み重ねた時間は、ちゃんとここに残っています。
            <br />
            また今日から、一緒に育てていきましょう。
          </>
        }
      />

      <div className="bg-background flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <div className="mb-8 lg:hidden">
          <BrandLogo size="md" accent="primary" />
        </div>

        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">おかえりなさい</h2>
            <p className="text-muted-foreground text-base">
              あなたの積み重ねは、ここに残っています。
            </p>
          </div>

          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email" className="text-sm font-semibold">
                メールアドレス
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="example@email.com"
                aria-invalid={!!errors.email}
                className="h-12 text-base"
                {...register("email")}
              />
              {errors.email && <p className="text-destructive text-sm">{errors.email.message}</p>}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="password" className="text-sm font-semibold">
                パスワード
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="例：8文字以上のパスワード"
                aria-invalid={!!errors.password}
                className="h-12 text-base"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-destructive text-sm">{errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              className="bg-primary hover:bg-primary/90 h-12 w-full text-base font-semibold text-white shadow-sm"
              isLoading={isSubmitting}
            >
              ログイン
            </Button>
          </form>

          <GoogleAuthButton
            isLoading={isGoogleLoading}
            onClick={onGoogleSignIn}
            label="Google でログイン"
          />

          <p className="text-muted-foreground text-center text-sm">
            アカウントをお持ちでない方は{" "}
            <Link to="/signup" className="text-primary font-semibold hover:underline">
              新規登録
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
