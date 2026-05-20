"use client";

import { PiChatTextDuotone } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";

import { SectionCard } from "../SectionCard";

type MemoSectionProps = {
  memo: string;
  isSaving: boolean;
  onMemoChange: (value: string) => void;
  onSave: () => void;
};

export const MemoSection = ({
  memo,
  isSaving,
  onMemoChange,
  onSave,
}: MemoSectionProps): React.JSX.Element => {
  return (
    <SectionCard
      title="ひとことメモ"
      icon={<PiChatTextDuotone className="text-primary size-4.5" />}
    >
      <textarea
        value={memo}
        onChange={(e) => onMemoChange(e.target.value)}
        placeholder="今週がんばったこと、気づいたこと、来週意識したいこと..."
        className="border-border bg-background text-foreground placeholder:text-muted-foreground focus:ring-ring/50 min-h-[100px] w-full resize-none rounded-lg border p-3 text-sm leading-relaxed outline-none focus:ring-2"
        maxLength={2000}
      />
      <div className="mt-2 flex items-center justify-between">
        <span className="text-muted-foreground text-xs">{memo.length} / 2000</span>
        <Button size="sm" onClick={onSave} isLoading={isSaving}>
          保存
        </Button>
      </div>
    </SectionCard>
  );
};
