"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  PiCheckCircleDuotone,
  PiFloppyDiskBold,
  PiLightbulbDuotone,
  PiTargetDuotone,
} from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";

import type { ReflectionNote } from "../../../types/review";

type Props = {
  initialNote: ReflectionNote | null;
  isSaving: boolean;
  onSave: (note: ReflectionNote) => void;
  onDirtyChange: (isDirty: boolean) => void;
};

const FIELDS = [
  {
    key: "achievement" as const,
    label: "今週できたこと",
    hint: "小さなことでもOK",
    icon: PiCheckCircleDuotone,
    iconColor: "text-emerald-500",
    bgColor: "bg-emerald-50 dark:bg-emerald-500/10",
    placeholder: "例: 朝の集中タイムを3日続けられた",
  },
  {
    key: "improvement" as const,
    label: "気づいたこと・改善したいこと",
    hint: "うまくいかなかったことも大事な学び",
    icon: PiLightbulbDuotone,
    iconColor: "text-amber-500",
    bgColor: "bg-amber-50 dark:bg-amber-500/10",
    placeholder: "例: 午後は集中が落ちるので、軽いタスクに切り替えた方がよさそう",
  },
  {
    key: "nextAction" as const,
    label: "来週チャレンジすること",
    hint: "具体的なアクションを1つ決めるだけで十分",
    icon: PiTargetDuotone,
    iconColor: "text-blue-500",
    bgColor: "bg-blue-50 dark:bg-blue-500/10",
    placeholder: "例: 午前中にポモドーロ3つ終わらせることを目標にする",
  },
] as const;

const MAX_LENGTH = 2000;

export const ReflectionNoteForm = ({
  initialNote,
  isSaving,
  onSave,
  onDirtyChange,
}: Props): React.ReactNode => {
  const [achievement, setAchievement] = useState<string>(initialNote?.achievement ?? "");
  const [improvement, setImprovement] = useState<string>(initialNote?.improvement ?? "");
  const [nextAction, setNextAction] = useState<string>(initialNote?.nextAction ?? "");

  const initialRef = useRef<ReflectionNote | null>(initialNote);

  const values = { achievement, improvement, nextAction };
  const setters = {
    achievement: setAchievement,
    improvement: setImprovement,
    nextAction: setNextAction,
  };

  // ダーティ判定
  useEffect(() => {
    const initial = initialRef.current;
    const isDirty =
      achievement !== (initial?.achievement ?? "") ||
      improvement !== (initial?.improvement ?? "") ||
      nextAction !== (initial?.nextAction ?? "");
    onDirtyChange(isDirty);
  }, [achievement, improvement, nextAction, onDirtyChange]);

  const handleSubmit = useCallback(
    (e: React.FormEvent): void => {
      e.preventDefault();
      onSave({
        achievement: achievement.trim() || null,
        improvement: improvement.trim() || null,
        nextAction: nextAction.trim() || null,
        memo: null,
      });
    },
    [achievement, improvement, nextAction, onSave],
  );

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {FIELDS.map(({ key, label, hint, icon: Icon, iconColor, bgColor, placeholder }) => (
        <div key={key} className="border-border overflow-hidden rounded-xl border">
          <div className={`flex items-center gap-2 px-4 py-2.5 ${bgColor}`}>
            <Icon className={`size-4.5 ${iconColor}`} />
            <label className="text-foreground text-sm font-semibold">{label}</label>
            <span className="text-muted-foreground ml-auto text-xs">{hint}</span>
          </div>
          <div className="px-4 py-3">
            <textarea
              value={values[key]}
              onChange={(e) => setters[key](e.target.value)}
              placeholder={placeholder}
              maxLength={MAX_LENGTH}
              rows={5}
              className="border-border bg-background text-foreground placeholder:text-muted-foreground/40 focus:border-primary/50 focus:ring-primary/20 w-full resize-y rounded-lg border px-3 py-2.5 text-sm leading-relaxed transition-colors focus:ring-2 focus:outline-none"
            />
          </div>
        </div>
      ))}
      <div className="flex justify-end">
        <Button type="submit" disabled={isSaving}>
          <PiFloppyDiskBold className="size-4" />
          {isSaving ? "保存中..." : "保存する"}
        </Button>
      </div>
    </form>
  );
};
