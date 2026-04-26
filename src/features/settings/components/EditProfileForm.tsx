"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { PiUserCircleDuotone } from "react-icons/pi";
import { toast } from "sonner";

import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { useAuth } from "@shared/hooks/useAuth";

import { updateProfileSchema } from "@external/dto/settings/settings.dto";

import { updateProfile } from "@features/settings/fetchers/updateProfile";

import { showErrorToast } from "@lib/api-client";
import { getUserDisplayName } from "@lib/auth";

import type { UpdateProfileFormData } from "@external/dto/settings/settings.dto";

export function EditProfileForm() {
  const { user } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: getUserDisplayName(user),
    },
  });

  useEffect(() => {
    if (!user) return;
    reset({ name: getUserDisplayName(user) });
  }, [user, reset]);

  const onSubmit = async (data: UpdateProfileFormData) => {
    try {
      await updateProfile({ name: data.name });
      toast.success("プロフィールを更新しました");
    } catch (e: unknown) {
      showErrorToast(e, "プロフィールの更新に失敗しました");
    }
  };

  return (
    <div className="border-border bg-card rounded-xl border">
      <div className="border-border border-b px-6 py-4">
        <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
          <PiUserCircleDuotone className="text-muted-foreground size-4" />
          プロフィール編集
        </h3>
        <p className="text-muted-foreground mt-0.5 text-xs">名前を変更できます</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5 px-6 py-6">
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">名前</Label>
          <Input
            id="name"
            placeholder="山田 太郎"
            className="h-11"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          {errors.name && <p className="text-destructive text-sm">{errors.name.message}</p>}
        </div>

        <div className="flex justify-end pt-1">
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? "保存中..." : "変更を保存"}
          </Button>
        </div>
      </form>
    </div>
  );
}
