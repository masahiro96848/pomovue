"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@components/ui/Button";
import { Input } from "@components/ui/Input";
import { Label } from "@components/ui/Label";
import { Modal } from "@components/ui/Modal";

import { createMilestoneSchema } from "@schemas/milestone";

import type { Milestone } from "../types";
import type { CreateMilestoneInput } from "@schemas/milestone";

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateMilestoneInput) => Promise<void>;
  milestone?: Milestone | null;
};

export function MilestoneFormModal({ open, onClose, onSubmit, milestone }: Props) {
  const isEdit = !!milestone;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateMilestoneInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Zod transform と exactOptionalPropertyTypes の型不一致を回避
    resolver: zodResolver(createMilestoneSchema) as any,
  });

  useEffect(() => {
    if (open) {
      reset(
        milestone
          ? {
              title: milestone.title,
              description: milestone.description ?? "",
              startDate: milestone.startDate ?? "",
              endDate: milestone.endDate ?? "",
            }
          : { title: "", description: "" },
      );
    }
  }, [open, milestone, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "マイルストーンを編集" : "マイルストーンを作成"}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            キャンセル
          </Button>
          <Button type="submit" form="milestone-form" disabled={isSubmitting}>
            {isSubmitting ? (isEdit ? "更新中..." : "作成中...") : isEdit ? "更新" : "作成"}
          </Button>
        </>
      }
    >
      <form id="milestone-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="milestone-title">
            マイルストーン名 <span className="text-destructive">*</span>
          </Label>
          <Input
            id="milestone-title"
            placeholder="例：MVP リリース"
            aria-invalid={!!errors.title}
            {...register("title")}
          />
          {errors.title && <p className="text-destructive text-sm">{errors.title.message}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="milestone-description">説明（任意）</Label>
          <textarea
            id="milestone-description"
            rows={2}
            placeholder="マイルストーンの概要を入力"
            className="border-input bg-muted/40 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-lg border px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-2"
            {...register("description")}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label>期間（任意）</Label>
          <div className="flex items-center gap-2">
            <Input
              id="milestone-start-date"
              type="date"
              className="w-40"
              {...register("startDate")}
            />
            <span className="text-muted-foreground text-sm">〜</span>
            <Input id="milestone-end-date" type="date" className="w-40" {...register("endDate")} />
          </div>
        </div>
      </form>
    </Modal>
  );
}
