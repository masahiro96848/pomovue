import { useState } from "react";
import { PiChatTextDuotone } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";

import { SectionCard } from "./SectionCard";

type MemoSectionProps = {
  initialMemo: string;
  isSaving: boolean;
  onSave: (memo: string) => void;
};

const MAX_MEMO_LENGTH = 2000;

// 週が変わったら親が key={weekStartDate} で再マウントし、下書きをリセットする想定。
export const MemoSection = ({ initialMemo, isSaving, onSave }: MemoSectionProps) => {
  const [memo, setMemo] = useState<string>(initialMemo);

  return (
    <SectionCard
      title="ひとことメモ"
      icon={<PiChatTextDuotone className="text-primary size-4.5" />}
    >
      <textarea
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
        placeholder="今週がんばったこと、気づいたこと、来週意識したいこと..."
        className="border-border bg-background text-foreground placeholder:text-muted-foreground focus:ring-ring/50 min-h-[100px] w-full resize-none rounded-lg border p-3 text-sm leading-relaxed outline-none focus:ring-2"
        maxLength={MAX_MEMO_LENGTH}
      />
      <div className="mt-2 flex items-center justify-between">
        <span className="text-muted-foreground text-xs">
          {memo.length} / {MAX_MEMO_LENGTH}
        </span>
        <Button size="sm" onClick={() => onSave(memo)} isLoading={isSaving}>
          保存
        </Button>
      </div>
    </SectionCard>
  );
};
