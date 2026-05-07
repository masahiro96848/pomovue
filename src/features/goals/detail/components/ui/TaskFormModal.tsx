"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { Modal } from "@shared/components/ui/Modal";
import { cn } from "@shared/lib/utils";

import { createTaskSchema, taskStatusSchema, updateTaskSchema } from "@external/dto/task/task.dto";

import { TASK_PRIORITY } from "../../../constants";

import type { z } from "zod";
import type { Milestone } from "../../types/milestone";
import type { Task } from "../../types/task";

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

export function TaskFormModal({
  open,
  onClose,
  onSubmit,
  goalId,
  milestones,
  task,
  initialMilestoneId,
}: Props) {
  const isEdit = !!task;
  const openMilestones = milestones.filter((m) => m.status === "open");
  const isMilestoneLocked = !isEdit && !!initialMilestoneId;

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
            <Label htmlFor="task-milestone">マイルストーン</Label>
            <select
              id="task-milestone"
              disabled={isMilestoneLocked}
              className="border-input bg-muted/40 focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
              {...register("milestoneId")}
            >
              <option value="">なし</option>
              {openMilestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="task-description">説明（任意）</Label>
          <textarea
            id="task-description"
            rows={2}
            placeholder="タスクの詳細を入力"
            className="border-input bg-muted/40 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-lg border px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-2"
            {...register("description")}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="task-deadline">期限</Label>
          <Input id="task-deadline" type="date" {...register("deadline")} />
        </div>

        <input type="hidden" {...register("priority")} />
        <button
          type="button"
          className="flex cursor-pointer items-center justify-between select-none"
          onClick={() =>
            setValue("priority", watch("priority") ? "" : TASK_PRIORITY.HIGH, {
              shouldValidate: true,
            })
          }
        >
          <span className="text-sm font-medium">重要なタスクにする</span>
          <span
            className={cn(
              "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200",
              watch("priority") ? "bg-amber-500" : "bg-muted-foreground/30",
            )}
          >
            <span
              className={cn(
                "inline-block size-4 rounded-full bg-white shadow-sm transition-transform duration-200",
                watch("priority") ? "translate-x-6" : "translate-x-1",
              )}
            />
          </span>
        </button>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" type="button" onClick={onClose} disabled={isSubmitting}>
            キャンセル
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (isEdit ? "更新中..." : "作成中...") : isEdit ? "更新" : "作成"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
