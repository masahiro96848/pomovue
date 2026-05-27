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

import { createTaskSchema, updateTaskSchema } from "@external/dto/task/task.dto";

import { TASK_PRIORITY } from "../../../../constants";

import type { z } from "zod";
import type { Task } from "../../../types/task";

type TaskFormValues = z.input<typeof updateTaskSchema>;
type TaskFormOutput = z.output<typeof updateTaskSchema>;

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: TaskFormOutput) => Promise<void>;
  goalId: string;
  task?: Task | null;
};

export const TaskFormModal = ({ open, onClose, onSubmit, goalId, task }: Props) => {
  const isEdit = !!task;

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

  useEffect(() => {
    if (open) {
      reset(
        task
          ? {
              goalId,
              title: task.title,
              description: task.description ?? "",
              priority: task.priority === TASK_PRIORITY.HIGH ? TASK_PRIORITY.HIGH : "",
              scheduledDate: task.scheduledDate?.slice(0, 10) ?? "",
            }
          : {
              goalId,
              title: "",
              priority: "",
            },
      );
    }
  }, [open, task, goalId, reset]);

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
          <Label htmlFor="task-scheduled-date">予定日</Label>
          <DateInput id="task-scheduled-date" {...register("scheduledDate")} />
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
