import { valibotResolver } from "@hookform/resolvers/valibot";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";

import { DateInput } from "@shared/components/ui/DateInput";
import { FormFooter } from "@shared/components/ui/FormFooter";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { Modal } from "@shared/components/ui/Modal";
import { Select } from "@shared/components/ui/Select";
import { toDateString } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import { DEFAULT_GOAL_COLOR } from "@/components/pages/goals/shared/lib/goal-display";
import { GOAL_STATUSES, goalFormSchema } from "@/components/pages/goals/shared/schema";

import type { GoalFormValues } from "@/components/pages/goals/shared/schema";
import type { components } from "@external/api-client/generated/types";

type Goal = components["schemas"]["Goal"];
type GoalStatus = GoalFormValues["status"];

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: GoalFormValues) => Promise<void>;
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

const STATUS_LABELS: Record<GoalStatus, string> = {
  active: "進行中",
  completed: "完了",
  archived: "アーカイブ",
};

const STATUS_OPTIONS = GOAL_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

const createDefaultValues = (goal?: Goal | null): GoalFormValues =>
  goal
    ? {
        name: goal.name,
        description: goal.description ?? "",
        color: goal.color ?? DEFAULT_GOAL_COLOR,
        startDate: goal.startDate?.slice(0, 10) ?? "",
        endDate: goal.endDate?.slice(0, 10) ?? "",
        status: goal.status,
      }
    : {
        name: "",
        description: "",
        color: DEFAULT_GOAL_COLOR,
        startDate: toDateString(new Date()),
        endDate: "",
        status: "active",
      };

export const GoalFormModal = ({ open, onClose, onSubmit, goal }: Props) => {
  const isEdit = !!goal;

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<GoalFormValues>({
    resolver: valibotResolver(goalFormSchema),
    mode: "onChange",
    defaultValues: createDefaultValues(goal),
  });

  const selectedColor = useWatch({ control, name: "color" });
  const status = useWatch({ control, name: "status" });

  useEffect(() => {
    if (open) reset(createDefaultValues(goal));
  }, [open, goal, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "ゴールを編集" : "ゴールを作成"}
      autoFocus={false}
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
        id="goal-form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-5"
      >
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

        <div className="flex flex-col gap-2">
          <Label htmlFor="goal-description">説明（任意）</Label>
          <textarea
            id="goal-description"
            rows={2}
            placeholder="ゴールの概要を入力"
            className="border-input bg-muted/40 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-lg border px-3 py-2 text-base transition-colors outline-none focus-visible:ring-2 sm:text-sm"
            {...register("description")}
          />
          {errors.description && (
            <p className="text-destructive text-sm">{errors.description.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label>カラー</Label>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                title={color.label}
                onClick={() => setValue("color", color.value, { shouldDirty: true })}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full transition-transform hover:scale-110",
                  selectedColor === color.value && "ring-foreground scale-110 ring-2 ring-offset-2",
                )}
                style={{ backgroundColor: color.value }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label>期間（任意）</Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <DateInput
              id="goal-start-date"
              className="sm:w-40"
              {...register("startDate", { onChange: () => trigger("endDate") })}
            />
            <span className="text-muted-foreground hidden text-sm sm:inline">〜</span>
            <DateInput
              id="goal-end-date"
              className="sm:w-40"
              {...register("endDate", { onChange: () => trigger("endDate") })}
            />
          </div>
          {errors.endDate && <p className="text-destructive text-sm">{errors.endDate.message}</p>}
        </div>

        {isEdit && (
          <div className="flex flex-col gap-2">
            <Label>ステータス</Label>
            <Select
              value={status}
              onChange={(value) => setValue("status", value as GoalStatus, { shouldDirty: true })}
              options={STATUS_OPTIONS}
            />
          </div>
        )}
      </form>
    </Modal>
  );
};
