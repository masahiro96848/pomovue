import { useEffect, useState } from "react";

import { FormFooter } from "@shared/components/ui/FormFooter";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { Modal } from "@shared/components/ui/Modal";
import { PriorityToggle } from "@shared/components/ui/PriorityToggle";
import { Select } from "@shared/components/ui/Select";

import {
  TIME_OPTIONS,
  addMinutesToHourMinute,
  buildLocalIso,
  computeEstimatedPomodoros,
  extractHourMinute,
} from "../../shared/lib/time-options";

import type { CalendarTask, TaskGoal, TaskPriority } from "../../shared/types";

export type TaskFormResult = {
  title: string;
  description: string | null;
  goalId: string | null;
  priority: TaskPriority | null;
  scheduledDate: string | null;
  scheduledStartTime: string | null;
  scheduledEndTime: string | null;
  estimatedPomodoros: number | null;
};

type Props = {
  open: boolean;
  mode: "create" | "edit";
  task: CalendarTask | null;
  goals: TaskGoal[];
  defaultDate?: string;
  defaultStartHourMinute?: string;
  onClose: () => void;
  onSubmit: (result: TaskFormResult) => void;
};

const DEFAULT_DURATION_MINUTES = 30;

export const TaskFormModal = ({
  open,
  mode,
  task,
  goals,
  defaultDate,
  defaultStartHourMinute,
  onClose,
  onSubmit,
}: Props) => {
  const isEdit = mode === "edit";

  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [goalId, setGoalId] = useState<string>("");
  const [isPriority, setIsPriority] = useState<boolean>(false);
  const [dateStr, setDateStr] = useState<string>("");
  const [startHM, setStartHM] = useState<string>("");
  const [endHM, setEndHM] = useState<string>("");
  const [titleError, setTitleError] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    setTitleError(false);

    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? "");
      setGoalId(task.goalId ?? "");
      setIsPriority(task.priority === "high");
      setDateStr(task.scheduledDate?.slice(0, 10) ?? "");
      setStartHM(extractHourMinute(task.scheduledStartTime));
      setEndHM(extractHourMinute(task.scheduledEndTime));
      return;
    }

    setTitle("");
    setDescription("");
    setGoalId("");
    setIsPriority(false);
    setDateStr(defaultDate ?? "");
    if (defaultStartHourMinute) {
      setStartHM(defaultStartHourMinute);
      setEndHM(addMinutesToHourMinute(defaultStartHourMinute, DEFAULT_DURATION_MINUTES));
    } else {
      setStartHM("");
      setEndHM("");
    }
  }, [open, task, defaultDate, defaultStartHourMinute]);

  const pomoCount = computeEstimatedPomodoros(startHM, endHM);

  const handleStartChange = (next: string): void => {
    setStartHM(next);
    if (next && !endHM) {
      setEndHM(addMinutesToHourMinute(next, DEFAULT_DURATION_MINUTES));
    }
  };

  const handleSubmit = (): void => {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleError(true);
      return;
    }

    const scheduledStartTime = buildLocalIso(dateStr, startHM);
    const scheduledEndTime = buildLocalIso(dateStr, endHM);

    onSubmit({
      title: trimmed,
      description: description.trim() === "" ? null : description.trim(),
      goalId: goalId === "" ? null : goalId,
      priority: isPriority ? "high" : null,
      scheduledDate: dateStr === "" ? null : dateStr,
      scheduledStartTime,
      scheduledEndTime,
      estimatedPomodoros: computeEstimatedPomodoros(startHM, endHM),
    });
  };

  const goalOptions = [
    { value: "", label: "なし" },
    ...goals.map((g) => ({
      value: g.id,
      label: g.name,
      icon: g.color ? (
        <span className="inline-block size-3 rounded-full" style={{ backgroundColor: g.color }} />
      ) : undefined,
    })),
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "タスクを編集" : "タスクを追加"}
      size="lg"
      footer={
        <FormFooter
          isEdit={isEdit}
          isSubmitting={false}
          onCancel={onClose}
          onSubmit={handleSubmit}
        />
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="task-title">
            タスク名 <span className="text-destructive">*</span>
          </Label>
          <Input
            id="task-title"
            placeholder="例：資料を作成する"
            aria-invalid={titleError}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleError) setTitleError(false);
            }}
          />
          {titleError && <p className="text-destructive text-sm">タスク名を入力してください</p>}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="task-date">日付</Label>
            <Input
              id="task-date"
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>開始時刻</Label>
            <Select
              value={startHM}
              onChange={handleStartChange}
              options={TIME_OPTIONS}
              placeholder="--:--"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>終了時刻</Label>
            <Select value={endHM} onChange={setEndHM} options={TIME_OPTIONS} placeholder="--:--" />
          </div>
        </div>

        {pomoCount !== null && (
          <p className="text-muted-foreground text-xs">
            🍅 推定 <span className="text-foreground font-bold">{pomoCount}</span> pomo
            <span className="ml-2">（30 分 = 1 pomo として自動計算）</span>
          </p>
        )}

        {goals.length > 0 && (
          <div className="flex flex-col gap-2">
            <Label>ゴール（任意）</Label>
            <Select value={goalId} onChange={setGoalId} options={goalOptions} placeholder="なし" />
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="task-description">説明（任意）</Label>
          <textarea
            id="task-description"
            rows={2}
            placeholder="タスクの詳細を入力"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="border-input bg-muted/40 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-lg border px-3 py-2 text-base transition-colors outline-none focus-visible:ring-2 md:text-sm"
          />
        </div>

        <PriorityToggle checked={isPriority} onChange={setIsPriority} />
      </div>
    </Modal>
  );
};
