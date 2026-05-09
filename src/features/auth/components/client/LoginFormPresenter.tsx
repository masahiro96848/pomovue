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

import { loginSchema } from "@external/dto/auth/auth.dto";

import { GoogleIcon } from "./ui/GoogleIcon";

import type { LoginFormData } from "@external/dto/auth/auth.dto";

type Props = {
  onSubmit: (data: LoginFormData) => Promise<void>;
  onGoogleAuth: () => void;
};

export const LoginFormPresenter = ({ onSubmit, onGoogleAuth }: Props) => {
  const [isGoogleLoading, setIsGoogleLoading] = useState<boolean>(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
  });

  return (
    <div className="flex min-h-dvh">
      <BrandPanel
        title={
          <>
            毎週、少しずつ、
            <br />
            うまくなる。
          </>
        }
        subtitle={
          <>
            やった自分は、ちゃんと残っています。
            <br />
            おかえりなさい、また積み上げていきましょう。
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
              先週のあなたが、ちゃんとここに残っています。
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
            Google でログイン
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

            <Button
              type="submit"
              className="bg-primary hover:bg-primary/90 h-12 w-full text-base font-semibold text-white shadow-sm"
              isLoading={isSubmitting}
            >
              ログイン
            </Button>
          </form>

          <p className="text-muted-foreground text-center text-sm">
            アカウントをお持ちでない方は{" "}
            <Link href="/signup" className="text-primary font-semibold hover:underline">
              新規登録
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
