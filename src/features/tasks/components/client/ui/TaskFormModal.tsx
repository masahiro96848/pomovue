"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { Modal } from "@shared/components/ui/Modal";
import { Select } from "@shared/components/ui/Select";
import { cn } from "@shared/lib/utils";

import { createTaskSchema } from "@external/dto/task/task.dto";

import { TASK_PRIORITY } from "../../../constants";

import type { CreateTaskInput } from "@external/dto/task/task.dto";
import type { Goal } from "@features/goals/list/types/goal";
import type { z } from "zod";
import type { KanbanTask } from "../../../types/kanban";

type FormValues = z.input<typeof createTaskSchema>;

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTaskInput, keepOpen?: boolean) => Promise<void>;
  goals: Goal[];
  task?: KanbanTask | null;
  defaultScheduledDate?: string | undefined;
};

function formatScheduledDateLabel(dateStr: string | undefined): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return null;
  const dayNames = ["日", "月", "火", "水", "木", "金", "土"];
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const dow = dayNames[d.getDay()]!;
  return `${m}/${day}（${dow}）`;
}

export function TaskFormModal({
  open,
  onClose,
  onSubmit,
  goals,
  task,
  defaultScheduledDate,
}: Props) {
  const isEdit = !!task;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, CreateTaskInput>({
    resolver: zodResolver(createTaskSchema),
    mode: "onChange",
  });

  const submitAndClose = handleSubmit(async (data) => {
    await onSubmit(data, false);
  });

  const submitAndContinue = handleSubmit(async (data) => {
    await onSubmit(data, true);
    reset({
      goalId: data.goalId ?? "",
      title: "",
      description: "",
      priority: data.priority ?? "",
      scheduledDate: data.scheduledDate ?? defaultScheduledDate ?? "",
    });
  });

  useEffect(() => {
    if (open) {
      reset(
        task
          ? {
              goalId: task.goalId ?? "",
              title: task.title,
              description: task.description ?? "",
              priority: task.priority === TASK_PRIORITY.HIGH ? TASK_PRIORITY.HIGH : "",
              scheduledDate: task.scheduledDate?.slice(0, 10) ?? "",
            }
          : {
              goalId: "",
              title: "",
              priority: "",
              scheduledDate: defaultScheduledDate ?? "",
            },
      );
    }
  }, [open, task, defaultScheduledDate, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "タスクを編集" : "タスクを追加"}
      size="2xl"
      autoFocus={false}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            キャンセル
          </Button>
          {!isEdit && (
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => submitAndContinue()}
              className="hidden sm:inline-flex"
            >
              {isSubmitting ? "作成中..." : "作成して続ける"}
            </Button>
          )}
          <Button type="button" onClick={() => submitAndClose()} disabled={isSubmitting}>
            {isSubmitting ? (isEdit ? "更新中..." : "作成中...") : isEdit ? "更新" : "作成"}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={submitAndClose} noValidate className="flex flex-col gap-5">
        {defaultScheduledDate && !isEdit && (
          <div className="bg-primary/10 text-primary inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-sm font-medium">
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="1" y="2" width="12" height="11" rx="1.5" />
              <line x1="1" y1="5.5" x2="13" y2="5.5" />
              <line x1="4" y1="1" x2="4" y2="3" />
              <line x1="10" y1="1" x2="10" y2="3" />
            </svg>
            {formatScheduledDateLabel(defaultScheduledDate)}
          </div>
        )}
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
            <Label htmlFor="task-description">説明（任意）</Label>
            <textarea
              id="task-description"
              rows={2}
              placeholder="タスクの詳細を入力"
              className="border-input bg-muted/40 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-lg border px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-2"
              {...register("description")}
            />
          </div>
        )}

        {goals.length > 0 && (
          <div className="flex flex-col gap-2">
            <Label>ゴール（任意）</Label>
            <Select
              value={watch("goalId") ?? ""}
              onChange={(v) => setValue("goalId", v, { shouldValidate: true })}
              placeholder="なし"
              options={[
                { value: "", label: "なし" },
                ...goals.map((g) => ({
                  value: g.id,
                  label: g.name,
                  icon: g.color ? (
                    <span
                      className="inline-block size-3 rounded-full"
                      style={{ backgroundColor: g.color }}
                    />
                  ) : undefined,
                })),
              ]}
            />
          </div>
        )}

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

        <input type="hidden" {...register("scheduledDate")} />
      </form>
    </Modal>
  );
}
