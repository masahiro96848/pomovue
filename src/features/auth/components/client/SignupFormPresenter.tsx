"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { BrandLogo } from "@shared/components/shared/BrandLogo";
import { BrandPanel } from "@shared/components/shared/BrandPanel";
import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";

import { signupFormSchema } from "@external/dto/auth/auth.dto";

import { GoogleIcon } from "./ui/GoogleIcon";

import type { SignupFormData } from "@external/dto/auth/auth.dto";

type Props = {
  onSubmit: (data: SignupFormData) => Promise<void>;
  onGoogleAuth: () => void;
};

export const SignupFormPresenter = ({ onSubmit, onGoogleAuth }: Props) => {
  const [isGoogleLoading, setIsGoogleLoading] = useState<boolean>(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupFormSchema),
    mode: "onChange",
  });

  return (
    <div className="flex min-h-dvh">
      <BrandPanel
        title={
          <>
            来週の自分が、
            <br />
            振り返れる場所へ。
          </>
        }
        subtitle={
          <>
            1 週間後、やったことが勝手にまとまります。
            <br />3 日坊主でも、また戻ってこれる場所です。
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
            <p className="text-muted-foreground text-base">
              メールアドレスだけ。30 秒で、振り返りが始まります。
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-12 w-full text-base font-semibold shadow-sm"
            isLoading={isGoogleLoading}
            onClick={() => {
              setIsGoogleLoading(true);
              onGoogleAuth();
            }}
          >
            <GoogleIcon />
            Google でアカウント作成
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background text-muted-foreground px-2">または</span>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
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

          <p className="text-muted-foreground text-center text-sm">
            すでにアカウントをお持ちの方は{" "}
            <Link href="/login" className="text-primary font-semibold hover:underline">
              ログイン
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
