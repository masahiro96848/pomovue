"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { PiCalendarDotsDuotone, PiEnvelopeDuotone, PiUserCircleDuotone } from "react-icons/pi";
import { toast } from "sonner";

import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";

import { updateProfileSchema } from "@external/dto/settings/settings.dto";

import { showErrorToast } from "@lib/api-client";
import { getUserDisplayName, getUserInitial } from "@lib/auth";

import type { UpdateProfileFormData } from "@external/dto/settings/settings.dto";
import type { User } from "@supabase/supabase-js";

const formatJoinedDate = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Tokyo",
  }).format(d);
};

type Props = {
  user: User | null;
  onUpdateProfile: (input: { name: string }) => Promise<void>;
};

export const ProfilePresenter = ({ user, onUpdateProfile }: Props) => {
  const displayName = getUserDisplayName(user);
  const initial = getUserInitial(user);
  const joinedAt = formatJoinedDate(user?.created_at);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    mode: "onChange",
    defaultValues: {
      name: displayName,
    },
  });

  useEffect(() => {
    if (!user) return;
    reset({ name: getUserDisplayName(user) });
  }, [user, reset]);

  const onSubmit = async (data: UpdateProfileFormData) => {
    try {
      await onUpdateProfile({ name: data.name });
      toast.success("プロフィールを更新しました");
    } catch (e: unknown) {
      showErrorToast(e, "プロフィールの更新に失敗しました");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* プロフィールカード */}
      <section className="border-border bg-card rounded-xl border">
        <div className="flex items-center gap-4 p-5 sm:gap-5 sm:p-6">
          <div
            className="bg-secondary text-foreground flex size-16 shrink-0 items-center justify-center rounded-full text-xl font-bold sm:size-[72px] sm:text-2xl"
            aria-hidden
          >
            {initial}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="text-muted-foreground text-xs font-semibold tracking-[0.14em]">
              プロフィール
            </p>
            <h2 className="text-foreground truncate text-lg font-bold sm:text-xl">
              {displayName || "—"}
            </h2>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
                <PiEnvelopeDuotone className="size-3.5 shrink-0" />
                <span className="truncate">{user?.email ?? "—"}</span>
              </div>
              <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                <PiCalendarDotsDuotone className="size-3.5 shrink-0" />
                <span>登録日: {joinedAt}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* プロフィール編集フォーム */}
      <div className="border-border bg-card rounded-xl border">
        <div className="border-border border-b px-6 py-4">
          <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <PiUserCircleDuotone className="text-muted-foreground size-4" />
            プロフィール編集
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">名前を変更できます</p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-5 px-6 py-6"
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">名前</Label>
            <Input
              id="name"
              placeholder="例：山田 太郎"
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
    </div>
  );
};
