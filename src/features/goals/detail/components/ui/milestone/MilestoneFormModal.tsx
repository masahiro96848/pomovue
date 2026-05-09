"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { DateInput } from "@shared/components/ui/DateInput";
import { FormFooter } from "@shared/components/ui/FormFooter";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { Modal } from "@shared/components/ui/Modal";

import { createMilestoneSchema } from "@external/dto/milestone/milestone.dto";

import type { CreateMilestoneInput } from "@external/dto/milestone/milestone.dto";
import type { z } from "zod";
import type { Milestone } from "../../../types/milestone";

type MilestoneFormValues = z.input<typeof createMilestoneSchema>;

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateMilestoneInput) => Promise<void>;
  milestone?: Milestone | null;
};

export const MilestoneFormModal = ({ open, onClose, onSubmit, milestone }: Props) => {
  const isEdit = !!milestone;

  const {
    register,
    handleSubmit,
    reset,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<MilestoneFormValues, unknown, CreateMilestoneInput>({
    resolver: zodResolver(createMilestoneSchema),
    mode: "onChange",
  });

  useEffect(() => {
    if (open) {
      reset(
        milestone
          ? {
              title: milestone.title,
              description: milestone.description ?? "",
              startDate: milestone.startDate?.slice(0, 10) ?? "",
              endDate: milestone.endDate?.slice(0, 10) ?? "",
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
        <FormFooter
          isEdit={isEdit}
          isSubmitting={isSubmitting}
          onCancel={onClose}
          onSubmit={handleSubmit(onSubmit)}
        />
      }
    >
      <form
        id="milestone-form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-5"
      >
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
            className="border-input bg-muted/40 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-lg border px-3 py-2 text-base transition-colors outline-none focus-visible:ring-2 md:text-sm"
            {...register("description")}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label>期間（任意）</Label>
          <div className="flex items-center gap-2">
            <DateInput
              id="milestone-start-date"
              className="w-40"
              {...register("startDate", {
                onChange: () => trigger("endDate"),
              })}
            />
            <span className="text-muted-foreground text-sm">〜</span>
            <DateInput
              id="milestone-end-date"
              className="w-40"
              {...register("endDate", {
                onChange: () => trigger("endDate"),
              })}
            />
          </div>
          {errors.endDate && <p className="text-destructive text-sm">{errors.endDate.message}</p>}
        </div>
      </form>
    </Modal>
  );
};
