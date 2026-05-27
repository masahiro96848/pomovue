"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { Modal } from "@shared/components/ui/Modal";
import { PriorityToggle } from "@shared/components/ui/PriorityToggle";
import { Select } from "@shared/components/ui/Select";

import { createTaskSchema, updateTaskSchema } from "@external/dto/task/task.dto";

import { TASK_PRIORITY } from "../../../constants";

import type { Goal } from "@features/goals/list/types/goal";
import type { z } from "zod";
import type { KanbanTask } from "../../../types/kanban";

type FormValues = z.input<typeof updateTaskSchema>;
type FormOutput = z.output<typeof updateTaskSchema>;

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: FormOutput, keepOpen?: boolean) => Promise<void>;
  goals: Goal[];
  task?: KanbanTask | null;
  defaultScheduledDate?: string | undefined;
  defaultStartHourMinute?: string | undefined;
};

const DEFAULT_DURATION_MINUTES = 30;
const SLOT_MINUTES = 30;

const buildTimeOptions = (): { value: string; label: string }[] => {
  const slotsPerDay = (24 * 60) / SLOT_MINUTES;
  return Array.from({ length: slotsPerDay }, (_, i) => {
    const total = i * SLOT_MINUTES;
    const hh = Math.floor(total / 60)
      .toString()
      .padStart(2, "0");
    const mm = (total % 60).toString().padStart(2, "0");
    const value = `${hh}:${mm}`;
    return { value, label: value };
  });
};

const TIME_OPTIONS = buildTimeOptions();

const extractHourMinute = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
};

const addMinutesToHourMinute = (hm: string, minutes: number): string => {
  const [h = "0", m = "0"] = hm.split(":");
  const total = Number(h) * 60 + Number(m) + minutes;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${hh.toString().padStart(2, "0")}:${mm.toString().padStart(2, "0")}`;
};

const computeDurationMinutes = (start: string, end: string): number => {
  if (!start || !end) return 0;
  const [sh = "0", sm = "0"] = start.split(":");
  const [eh = "0", em = "0"] = end.split(":");
  return Number(eh) * 60 + Number(em) - (Number(sh) * 60 + Number(sm));
};

const computePomodoros = (start: string, end: string): number => {
  const duration = computeDurationMinutes(start, end);
  return duration > 0 ? Math.ceil(duration / 30) : 0;
};

export const TaskFormModal = ({
  open,
  onClose,
  onSubmit,
  goals,
  task,
  defaultScheduledDate,
  defaultStartHourMinute,
}: Props) => {
  const isEdit = !!task;

  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(isEdit ? updateTaskSchema : createTaskSchema),
    mode: "onChange",
  });

  const buildScheduledTimes = (
    scheduledDate: string,
  ): {
    scheduledStartTime: string | null;
    scheduledEndTime: string | null;
    estimatedPomodoros: number | null;
  } => {
    if (!scheduledDate || !startTime || !endTime) {
      return { scheduledStartTime: null, scheduledEndTime: null, estimatedPomodoros: null };
    }
    const start = new Date(`${scheduledDate}T${startTime}:00`);
    const end = new Date(`${scheduledDate}T${endTime}:00`);
    const pomo = computePomodoros(startTime, endTime);
    return {
      scheduledStartTime: start.toISOString(),
      scheduledEndTime: end.toISOString(),
      estimatedPomodoros: pomo > 0 ? pomo : null,
    };
  };

  const submitAndClose = handleSubmit(async (data) => {
    const merged = { ...data, ...buildScheduledTimes(data.scheduledDate ?? "") };
    await onSubmit(merged, false);
  });

  useEffect(() => {
    if (!open) return;
    if (task) {
      reset({
        goalId: task.goalId ?? "",
        title: task.title,
        description: task.description ?? "",
        priority: task.priority === TASK_PRIORITY.HIGH ? TASK_PRIORITY.HIGH : "",
        scheduledDate: task.scheduledDate?.slice(0, 10) ?? "",
      });
      setStartTime(extractHourMinute(task.scheduledStartTime));
      setEndTime(extractHourMinute(task.scheduledEndTime));
      return;
    }
    reset({
      goalId: "",
      title: "",
      priority: "",
      scheduledDate: defaultScheduledDate ?? "",
    });
    if (defaultStartHourMinute) {
      setStartTime(defaultStartHourMinute);
      setEndTime(addMinutesToHourMinute(defaultStartHourMinute, DEFAULT_DURATION_MINUTES));
    } else {
      setStartTime("");
      setEndTime("");
    }
  }, [open, task, defaultScheduledDate, defaultStartHourMinute, reset]);

  const pomoCount = computePomodoros(startTime, endTime);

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
          <Button
            type="button"
            onClick={() => submitAndClose()}
            isLoading={isSubmitting}
            className="min-w-[110px]"
          >
            {isEdit ? "更新" : "作成"}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={submitAndClose} noValidate className="flex flex-col gap-5">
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="task-date">日付</Label>
            <Input id="task-date" type="date" {...register("scheduledDate")} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>開始時刻</Label>
            <Select
              value={startTime}
              onChange={(next) => {
                setStartTime(next);
                if (next && !endTime) {
                  setEndTime(addMinutesToHourMinute(next, DEFAULT_DURATION_MINUTES));
                }
              }}
              options={TIME_OPTIONS}
              placeholder="--:--"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>終了時刻</Label>
            <Select
              value={endTime}
              onChange={setEndTime}
              options={TIME_OPTIONS}
              placeholder="--:--"
            />
          </div>
        </div>

        {pomoCount > 0 && (
          <p className="text-muted-foreground text-xs">
            🍅 推定 <span className="text-foreground font-bold">{pomoCount}</span> pomo
            <span className="ml-2">（30 分 = 1 pomo として自動計算）</span>
          </p>
        )}

        {isEdit && (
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
        <PriorityToggle
          checked={!!watch("priority")}
          onChange={(checked) =>
            setValue("priority", checked ? TASK_PRIORITY.HIGH : "", {
              shouldValidate: true,
            })
          }
        />
      </form>
    </Modal>
  );
};
