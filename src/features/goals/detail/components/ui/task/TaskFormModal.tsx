"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { DateInput } from "@shared/components/ui/DateInput";
import { FormFooter } from "@shared/components/ui/FormFooter";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { Modal } from "@shared/components/ui/Modal";
import { PriorityToggle } from "@shared/components/ui/PriorityToggle";
import { Select } from "@shared/components/ui/Select";

import { createTaskSchema, taskStatusSchema, updateTaskSchema } from "@external/dto/task/task.dto";

import { TASK_PRIORITY } from "../../../../constants";
import { formatMilestoneDateRange } from "../milestone/formatMilestoneDateRange";

import type { z } from "zod";
import type { Milestone } from "../../../types/milestone";
import type { Task } from "../../../types/task";

type TaskFormValues = z.input<typeof updateTaskSchema>;
type TaskFormOutput = z.output<typeof updateTaskSchema>;

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: TaskFormOutput) => Promise<void>;
  goalId: string;
  milestones: Milestone[];
  task?: Task | null;
  initialMilestoneId?: string | undefined;
};

const STATUS_OPTIONS = taskStatusSchema.options.map((s) => ({
  value: s,
  label: s === "todo" ? "未着手" : s === "in_progress" ? "進行中" : "完了",
}));

export const TaskFormModal = ({
  open,
  onClose,
  onSubmit,
  goalId,
  milestones,
  task,
  initialMilestoneId,
}: Props) => {
  const isEdit = !!task;
  const openMilestones = milestones.filter((m) => m.status === "open");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues, unknown, TaskFormOutput>({
    resolver: zodResolver(isEdit ? updateTaskSchema : createTaskSchema),
    mode: "onChange",
  });

  const selectedMilestoneId = initialMilestoneId ?? watch("milestoneId");
  const selectedMilestone = selectedMilestoneId
    ? (openMilestones.find((m) => m.id === selectedMilestoneId) ?? null)
    : null;
  const milestoneDateLabel = selectedMilestone
    ? formatMilestoneDateRange(selectedMilestone.startDate, selectedMilestone.endDate)
    : null;

  useEffect(() => {
    if (open) {
      reset(
        task
          ? {
              goalId,
              title: task.title,
              description: task.description ?? "",
              milestoneId: task.milestoneId ?? "",
              priority: task.priority === TASK_PRIORITY.HIGH ? TASK_PRIORITY.HIGH : "",
              deadline: task.deadline?.slice(0, 10) ?? "",
              status: task.status,
            }
          : {
              goalId,
              title: "",
              milestoneId: initialMilestoneId ?? "",
              priority: "",
            },
      );
    }
  }, [open, task, goalId, initialMilestoneId, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "タスクを編集" : "タスクを追加"}
      autoFocus={false}
    >
      <form
        onSubmit={handleSubmit((data) => onSubmit(data))}
        noValidate
        className="flex flex-col gap-5"
      >
        <input type="hidden" {...register("goalId")} />

        <div className="flex flex-col gap-2">
          <Label htmlFor="task-title">
            タスク名 <span className="text-destructive">*</span>
          </Label>
          <Input
            id="task-title"
            placeholder="例：資料を作成する"
            aria-invalid={!!errors.title}
            {...register("title")}
          />
          {errors.title && <p className="text-destructive text-sm">{errors.title.message}</p>}
        </div>

        {isEdit && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="task-status">ステータス</Label>
            <div className="bg-muted flex gap-1 rounded-xl p-1">
              {STATUS_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="flex flex-1 cursor-pointer items-center justify-center"
                >
                  <input
                    type="radio"
                    value={opt.value}
                    className="peer hidden"
                    {...register("status")}
                  />
                  <span className="peer-checked:bg-background peer-checked:text-foreground text-muted-foreground w-full rounded-lg px-3 py-2 text-center text-sm font-medium transition-all peer-checked:shadow-sm">
                    {opt.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        {openMilestones.length > 0 && (
          <div className="flex flex-col gap-2">
            <Label>
              マイルストーン
              {milestoneDateLabel && (
                <span className="bg-primary/10 text-primary ml-2 rounded-full px-2 py-0.5 text-xs font-medium">
                  {milestoneDateLabel}
                </span>
              )}
            </Label>
            {!isEdit && initialMilestoneId ? (
              <div className="border-input bg-muted/40 text-muted-foreground flex min-h-[44px] w-full items-center rounded-xl border px-4 py-2.5 text-sm font-medium">
                {openMilestones.find((m) => m.id === initialMilestoneId)?.title ?? "なし"}
              </div>
            ) : (
              <Select
                value={watch("milestoneId") ?? ""}
                onChange={(v) => setValue("milestoneId", v, { shouldDirty: true })}
                options={[
                  { value: "", label: "なし" },
                  ...openMilestones.map((m) => ({ value: m.id, label: m.title })),
                ]}
                placeholder="なし"
              />
            )}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="task-description">説明（任意）</Label>
          <textarea
            id="task-description"
            rows={2}
            placeholder="タスクの詳細を入力"
            className="border-input bg-muted/40 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-lg border px-3 py-2 text-base transition-colors outline-none focus-visible:ring-2 md:text-sm"
            {...register("description")}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="task-deadline">期限</Label>
          <DateInput id="task-deadline" {...register("deadline")} />
        </div>

        <input type="hidden" {...register("priority")} />
        <PriorityToggle
          checked={!!watch("priority")}
          onChange={(checked) =>
            setValue("priority", checked ? TASK_PRIORITY.HIGH : "", {
              shouldValidate: true,
            })
          }
        />

        <div className="flex justify-end gap-3 pt-2">
          <FormFooter
            isEdit={isEdit}
            isSubmitting={isSubmitting}
            onCancel={onClose}
            onSubmit={handleSubmit((data) => onSubmit(data))}
          />
        </div>
      </form>
    </Modal>
  );
};
