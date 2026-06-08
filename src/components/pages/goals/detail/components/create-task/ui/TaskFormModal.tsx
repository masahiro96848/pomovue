import { useEffect, useState } from "react";

import { FormFooter } from "@shared/components/ui/FormFooter";
import { Input } from "@shared/components/ui/Input";
import { Label } from "@shared/components/ui/Label";
import { Modal } from "@shared/components/ui/Modal";
import { PriorityToggle } from "@shared/components/ui/PriorityToggle";

import type { components } from "@external/api-client/generated/types";

type TaskPriority = components["schemas"]["TaskPriority"];

export type GoalTaskFormResult = {
  title: string;
  description: string | null;
  priority: TaskPriority | null;
  scheduledDate: string | null;
};

type Props = {
  open: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (result: GoalTaskFormResult) => void;
};

export const TaskFormModal = ({ open, isSubmitting, onClose, onSubmit }: Props) => {
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [isPriority, setIsPriority] = useState<boolean>(false);
  const [dateStr, setDateStr] = useState<string>("");
  const [titleError, setTitleError] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    setTitle("");
    setDescription("");
    setIsPriority(false);
    setDateStr("");
    setTitleError(false);
  }, [open]);

  const handleSubmit = (): void => {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleError(true);
      return;
    }
    onSubmit({
      title: trimmed,
      description: description.trim() === "" ? null : description.trim(),
      priority: isPriority ? "high" : null,
      scheduledDate: dateStr === "" ? null : dateStr,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="タスクを追加"
      size="lg"
      autoFocus={false}
      footer={
        <FormFooter
          isEdit={false}
          isSubmitting={isSubmitting}
          onCancel={onClose}
          onSubmit={handleSubmit}
        />
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="goal-task-title">
            タスク名 <span className="text-destructive">*</span>
          </Label>
          <Input
            id="goal-task-title"
            placeholder="例：単語を30個覚える"
            aria-invalid={titleError}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleError) setTitleError(false);
            }}
          />
          {titleError && <p className="text-destructive text-sm">タスク名を入力してください</p>}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="goal-task-date">日付（任意）</Label>
          <Input
            id="goal-task-date"
            type="date"
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="goal-task-description">説明（任意）</Label>
          <textarea
            id="goal-task-description"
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
