"use client";

import Link from "next/link";

import { BrandLogo } from "@/components/shared/BrandLogo";
import { BrandPanel } from "@/components/shared/BrandPanel";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { AuthDivider } from "@/features/auth/components/AuthDivider";
import { GoogleAuthButton } from "@/features/auth/components/GoogleAuthButton";
import { useLogin } from "@/features/auth/hooks/useLogin";
import { useOAuthError } from "@/features/auth/hooks/useOAuthError";

export const LoginForm = () => {
  useOAuthError();
  const { form, onSubmit } = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  return (
    <div className="flex min-h-screen">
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

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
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
                placeholder="パスワードを入力"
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
              disabled={isSubmitting}
            >
              {isSubmitting ? "ログイン中..." : "ログイン"}
            </Button>
          </form>

          <AuthDivider />
          <GoogleAuthButton label="Google でログイン" />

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
