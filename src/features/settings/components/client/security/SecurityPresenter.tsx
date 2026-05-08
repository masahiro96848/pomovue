"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  PiEyeDuotone,
  PiEyeSlashDuotone,
  PiLockDuotone,
  PiShieldCheckDuotone,
} from "react-icons/pi";
import { toast } from "sonner";

import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";

import { changePasswordSchema } from "@external/dto/settings/settings.dto";

import { getErrorMessage } from "@lib/api-client";

import type { ChangePasswordFormData } from "@external/dto/settings/settings.dto";

const PasswordInput = ({
  id,
  placeholder,
  invalid,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  placeholder: string;
  invalid?: boolean;
}) => {
  const [show, setShow] = useState<boolean>(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        placeholder={placeholder}
        className="h-11 pr-10"
        aria-invalid={invalid}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-0 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center transition-colors"
        aria-label={show ? "パスワードを隠す" : "パスワードを表示"}
      >
        {show ? <PiEyeSlashDuotone className="size-4" /> : <PiEyeDuotone className="size-4" />}
      </button>
    </div>
  );
};

type Props = {
  onUpdatePassword: (input: { currentPassword: string; newPassword: string }) => Promise<void>;
};

export const SecurityPresenter = ({ onUpdatePassword }: Props) => {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    mode: "onChange",
  });

  const onSubmit = async (data: ChangePasswordFormData) => {
    try {
      await onUpdatePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      toast.success("パスワードを変更しました");
      reset();
    } catch (e: unknown) {
      const message = getErrorMessage(e, "パスワードの変更に失敗しました");
      if (message.includes("現在のパスワード")) {
        setError("currentPassword", { message });
      } else {
        toast.error(message);
      }
    }
  };

  return (
    <div className="border-border bg-card rounded-xl border">
      <div className="border-border border-b px-6 py-4">
        <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
          <PiLockDuotone className="text-muted-foreground size-4" />
          パスワード変更
        </h3>
        <p className="text-muted-foreground mt-0.5 text-xs">
          定期的な変更でセキュリティを保ちましょう
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5 px-6 py-6">
        <div className="flex flex-col gap-2">
          <Label htmlFor="currentPassword">現在のパスワード</Label>
          <PasswordInput
            id="currentPassword"
            placeholder="現在のパスワード"
            invalid={!!errors.currentPassword}
            {...register("currentPassword")}
          />
          {errors.currentPassword && (
            <p className="text-destructive text-sm">{errors.currentPassword.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="newPassword">新しいパスワード</Label>
          <PasswordInput
            id="newPassword"
            placeholder="8文字以上で入力"
            invalid={!!errors.newPassword}
            {...register("newPassword")}
          />
          {errors.newPassword && (
            <p className="text-destructive text-sm">{errors.newPassword.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="confirmPassword">新しいパスワード（確認）</Label>
          <PasswordInput
            id="confirmPassword"
            placeholder="もう一度入力してください"
            invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-destructive text-sm">{errors.confirmPassword.message}</p>
          )}
        </div>

        <div className="border-border text-muted-foreground flex items-start gap-2 rounded-lg border border-dashed px-4 py-3">
          <PiShieldCheckDuotone className="text-muted-foreground mt-0.5 size-4 shrink-0" />
          <p className="text-xs leading-relaxed">
            英字・数字・記号を組み合わせた 8 文字以上のパスワードを推奨します
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "変更中..." : "パスワードを変更"}
          </Button>
        </div>
      </form>
    </div>
  );
};
