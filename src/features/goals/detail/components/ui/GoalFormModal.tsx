"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { Modal } from "@shared/components/ui/Modal";
import { Select } from "@shared/components/ui/Select";
import { cn } from "@shared/lib/utils";

import { PiCalendarDotsBold } from "react-icons/pi";

import { toDateString } from "@shared/lib/date";

import { createGoalSchema, goalStatusSchema } from "@external/dto/goal/goal.dto";

import type { CreateGoalInput, UpdateGoalInput } from "@external/dto/goal/goal.dto";
import type { z } from "zod";
import type { Goal } from "../../types/goal";

type GoalFormValues = z.input<typeof createGoalSchema>;
type GoalStatus = z.infer<typeof goalStatusSchema>;

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: UpdateGoalInput) => Promise<void>;
  goal?: Goal | null;
};

const COLORS = [
  { value: "#3b82f6", label: "Blue" },
  { value: "#10b981", label: "Green" },
  { value: "#f59e0b", label: "Yellow" },
  { value: "#8b5cf6", label: "Purple" },
  { value: "#ef4444", label: "Red" },
  { value: "#ec4899", label: "Pink" },
  { value: "#f97316", label: "Orange" },
  { value: "#6b7280", label: "Gray" },
];

const DEFAULT_COLOR = "#6b7280";

const STATUS_OPTIONS = goalStatusSchema.options.map((s) => ({
  value: s,
  label: s === "active" ? "進行中" : s === "completed" ? "完了" : "アーカイブ",
}));

export function GoalFormModal({ open, onClose, onSubmit, goal }: Props) {
  const isEdit = !!goal;
  const [goalStatus, setGoalStatus] = useState<GoalStatus>(goal?.status ?? "active");

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<GoalFormValues, unknown, CreateGoalInput>({
    resolver: zodResolver(createGoalSchema),
    mode: "onChange",
  });

  const selectedColor = useWatch({ control, name: "color" });

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGoalStatus(goal?.status ?? "active");
      reset(
        goal
          ? {
              name: goal.name,
              description: goal.description ?? "",
              color: goal.color ?? DEFAULT_COLOR,
              startDate: goal.startDate?.slice(0, 10) ?? "",
              endDate: goal.endDate?.slice(0, 10) ?? "",
            }
          : {
              name: "",
              description: "",
              color: DEFAULT_COLOR,
              startDate: toDateString(new Date()),
              endDate: "",
            },
      );
    }
  }, [open, goal, reset]);

  const handleFormSubmit = async (data: CreateGoalInput) => {
    if (isEdit && goal) {
      await onSubmit({
        ...data,
        status: goalStatus,
      });
    } else {
      await onSubmit(data);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "ゴールを編集" : "ゴールを作成"}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            キャンセル
          </Button>
          <Button type="button" onClick={handleSubmit(handleFormSubmit)} disabled={isSubmitting}>
            {isSubmitting ? (isEdit ? "更新中..." : "作成中...") : isEdit ? "更新" : "作成"}
          </Button>
        </>
      }
    >
      <form
        id="goal-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        noValidate
        className="flex flex-col gap-5"
      >
        {/* ゴール名 */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="goal-name">
            ゴール名 <span className="text-destructive">*</span>
          </Label>
          <Input
            id="goal-name"
            placeholder="例：仕事・個人・学習"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          {errors.name && <p className="text-destructive text-sm">{errors.name.message}</p>}
        </div>

        {/* 説明 */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="goal-description">説明（任意）</Label>
          <textarea
            id="goal-description"
            rows={2}
            placeholder="ゴールの概要を入力"
            className="border-input bg-muted/40 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-lg border px-3 py-2 text-base transition-colors outline-none focus-visible:ring-2 sm:text-sm"
            {...register("description")}
          />
        </div>

        {/* カラー */}
        <div className="flex flex-col gap-2">
          <Label>カラー</Label>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.label}
                onClick={() => setValue("color", c.value, { shouldDirty: true })}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full transition-transform hover:scale-110",
                  selectedColor === c.value && "ring-foreground scale-110 ring-2 ring-offset-2",
                )}
                style={{ backgroundColor: c.value }}
              />
            ))}
          </div>
        </div>

        {/* 期間 */}
        <div className="flex flex-col gap-2">
          <Label>期間（任意）</Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label
              htmlFor="goal-start-date"
              className="relative flex w-full cursor-pointer items-center sm:w-40"
            >
              <PiCalendarDotsBold className="text-muted-foreground pointer-events-none absolute left-3 size-4" />
              <Input
                id="goal-start-date"
                type="date"
                className="w-full cursor-pointer pl-9 [&::-webkit-calendar-picker-indicator]:opacity-0"
                {...register("startDate")}
              />
            </label>
            <span className="text-muted-foreground hidden text-sm sm:inline">〜</span>
            <label
              htmlFor="goal-end-date"
              className="relative flex w-full cursor-pointer items-center sm:w-40"
            >
              <PiCalendarDotsBold className="text-muted-foreground pointer-events-none absolute left-3 size-4" />
              <Input
                id="goal-end-date"
                type="date"
                className="w-full cursor-pointer pl-9 [&::-webkit-calendar-picker-indicator]:opacity-0"
                {...register("endDate")}
              />
            </label>
          </div>
        </div>

        {isEdit && (
          <div className="flex flex-col gap-2">
            <Label>ステータス</Label>
            <Select
              value={goalStatus}
              onChange={(v) => setGoalStatus(v as typeof goalStatus)}
              options={STATUS_OPTIONS}
            />
          </div>
        )}
      </form>
    </Modal>
  );
}
