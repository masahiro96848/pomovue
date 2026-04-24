"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@components/ui/Button";
import { Input } from "@components/ui/Input";
import { Label } from "@components/ui/Label";
import { Modal } from "@components/ui/Modal";

import { createTaskSchema, taskPrioritySchema, taskStatusSchema } from "@schemas/task";

import type { Milestone, Task } from "../types";
import type { CreateTaskInput } from "@schemas/task";

type TaskFormValues = {
  goalId: string;
  title: string;
  milestoneId?: string;
  description?: string;
  priority?: string;
  category?: string;
  deadline?: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTaskInput) => Promise<void>;
  goalId: string;
  milestones: Milestone[];
  task?: Task | null;
  initialMilestoneId?: string | undefined;
};

const PRIORITY_OPTIONS = [
  { value: "", label: "なし" },
  ...taskPrioritySchema.options.map((p) => ({
    value: p,
    label: p === "high" ? "高" : p === "medium" ? "中" : "低",
  })),
];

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
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Zod transform と exactOptionalPropertyTypes の型不一致を回避
    resolver: zodResolver(createTaskSchema) as any,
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
              priority: task.priority ?? "",
              deadline: task.deadline ?? "",
            }
          : {
              goalId,
              title: "",
              milestoneId: initialMilestoneId ?? "",
            },
      );
    }
  }, [open, task, goalId, initialMilestoneId, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "タスクを編集" : "タスクを追加"}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            キャンセル
          </Button>
          <Button type="submit" form="task-form" disabled={isSubmitting}>
            {isSubmitting ? (isEdit ? "更新中..." : "作成中...") : isEdit ? "更新" : "作成"}
          </Button>
        </>
      }
    >
      <form
        id="task-form"
        onSubmit={handleSubmit((data) => onSubmit(data as unknown as CreateTaskInput))}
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
                    defaultChecked={task?.status === opt.value}
                    name="task-status-radio"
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

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="task-priority">優先度</Label>
            <select
              id="task-priority"
              className="border-input bg-muted/40 focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm transition-colors outline-none focus-visible:ring-2"
              {...register("priority")}
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="task-deadline">期限</Label>
            <Input id="task-deadline" type="date" {...register("deadline")} />
          </div>
        </div>
      </form>
    </Modal>
  );
}
