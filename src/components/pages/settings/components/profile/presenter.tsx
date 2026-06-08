import { valibotResolver } from "@hookform/resolvers/valibot";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { PiCalendarDotsDuotone, PiEnvelopeDuotone, PiUserCircleDuotone } from "react-icons/pi";
import * as v from "valibot";

import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";

import type { components } from "@external/api-client/generated/types";

type SettingsProfile = components["schemas"]["SettingsProfile"];

const profileFormSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "名前を入力してください"),
    v.maxLength(50, "名前は50文字以内で入力してください"),
  ),
});

type ProfileFormValues = v.InferOutput<typeof profileFormSchema>;

const formatJoinedDate = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Tokyo",
  }).format(date);
};

const getInitial = (name: string): string => name.trim().charAt(0).toUpperCase() || "U";

type Props = {
  profile: SettingsProfile | undefined;
  onSubmit: (values: ProfileFormValues) => Promise<void>;
};

export const ProfilePresenter = ({ profile, onSubmit }: Props) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: valibotResolver(profileFormSchema),
    mode: "onChange",
    defaultValues: { name: profile?.name ?? "" },
  });

  useEffect(() => {
    if (profile) reset({ name: profile.name });
  }, [profile, reset]);

  const displayName = profile?.name ?? "—";

  return (
    <div className="flex flex-col gap-6">
      {/* プロフィールカード */}
      <section className="border-border bg-card rounded-xl border">
        <div className="flex items-center gap-4 p-5 sm:gap-5 sm:p-6">
          <div
            className="bg-secondary text-foreground flex size-16 shrink-0 items-center justify-center rounded-full text-xl font-bold sm:size-[72px] sm:text-2xl"
            aria-hidden
          >
            {getInitial(displayName)}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="text-muted-foreground text-xs font-semibold tracking-[0.14em]">
              プロフィール
            </p>
            <h2 className="text-foreground truncate text-lg font-bold sm:text-xl">{displayName}</h2>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
                <PiEnvelopeDuotone className="size-3.5 shrink-0" />
                <span className="truncate">{profile?.email ?? "—"}</span>
              </div>
              <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                <PiCalendarDotsDuotone className="size-3.5 shrink-0" />
                <span>登録日: {formatJoinedDate(profile?.createdAt)}</span>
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
            <Label htmlFor="profile-name">名前</Label>
            <Input
              id="profile-name"
              placeholder="例：山田 太郎"
              aria-invalid={!!errors.name}
              {...register("name")}
            />
            {errors.name && <p className="text-destructive text-sm">{errors.name.message}</p>}
          </div>

          <div className="flex justify-end pt-1">
            <Button type="submit" isLoading={isSubmitting} disabled={!isDirty}>
              変更を保存
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
