import { Link } from "react-router";

import { BrandLogo } from "@shared/components/shared/BrandLogo";
import { BrandPanel } from "@shared/components/shared/BrandPanel";
import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";

import { GoogleAuthButton } from "../shared/GoogleAuthButton";

import type { FormEventHandler } from "react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import type { SignupFormData } from "./schema";

type Props = {
  register: UseFormRegister<SignupFormData>;
  errors: FieldErrors<SignupFormData>;
  isSubmitting: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isGoogleLoading: boolean;
  onGoogleSignIn: () => void;
};

export const SignupPresenter = ({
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
            時間の使い方を、
            <br />
            育てていく。
          </>
        }
        subtitle={
          <>
            集中した時間は、自動で記録。
            <br />
            週末5分の振り返りを重ねるほど、少しずつ変わっていきます。
          </>
        }
      />

      <div className="bg-background flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <div className="mb-8 lg:hidden">
          <BrandLogo size="md" accent="primary" />
        </div>

        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">アカウント作成</h2>
            <p className="text-muted-foreground text-base">30 秒で、振り返りの習慣が始まります。</p>
          </div>

          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name" className="text-sm font-semibold">
                お名前
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="例：田中太郎"
                aria-invalid={!!errors.name}
                className="h-12 text-base"
                {...register("name")}
              />
              {errors.name && <p className="text-destructive text-sm">{errors.name.message}</p>}
            </div>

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

            <div className="flex flex-col gap-2">
              <Label htmlFor="passwordConfirmation" className="text-sm font-semibold">
                パスワード（確認）
              </Label>
              <Input
                id="passwordConfirmation"
                type="password"
                placeholder="例：パスワードをもう一度入力"
                aria-invalid={!!errors.passwordConfirmation}
                className="h-12 text-base"
                {...register("passwordConfirmation")}
              />
              {errors.passwordConfirmation && (
                <p className="text-destructive text-sm">{errors.passwordConfirmation.message}</p>
              )}
            </div>

            <Button
              type="submit"
              className="bg-primary hover:bg-primary/90 h-12 w-full text-base font-semibold text-white shadow-sm"
              isLoading={isSubmitting}
            >
              アカウントを作成
            </Button>
          </form>

          <GoogleAuthButton
            isLoading={isGoogleLoading}
            onClick={onGoogleSignIn}
            label="Google で登録"
          />

          <p className="text-muted-foreground text-center text-sm">
            すでにアカウントをお持ちの方は{" "}
            <Link to="/login" className="text-primary font-semibold hover:underline">
              ログイン
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
