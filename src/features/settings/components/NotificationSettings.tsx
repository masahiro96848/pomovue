"use client";

import { useState } from "react";
import { PiBellDuotone } from "react-icons/pi";
import { toast } from "sonner";

import { Button } from "@shared/components/ui/Button";
import { cn } from "@shared/lib/utils";

type ToggleItem = {
  id: string;
  label: string;
  description: string;
};

const EMAIL_ITEMS: ToggleItem[] = [
  {
    id: "email_weekly",
    label: "週次レポート",
    description: "毎週月曜日に先週のポモドーロサマリーをメールで送信",
  },
  {
    id: "email_reminder",
    label: "振り返りリマインダー",
    description: "週次レビューが未完了の場合にリマインダーを送信",
  },
  {
    id: "email_streak",
    label: "ストリーク達成通知",
    description: "連続達成の節目（7日・30日など）をメールでお知らせ",
  },
];

const PUSH_ITEMS: ToggleItem[] = [
  {
    id: "push_daily",
    label: "毎日のリマインド",
    description: "設定した時刻にポモドーロのリマインドを通知",
  },
  {
    id: "push_milestone",
    label: "マイルストーン通知",
    description: "ポモドーロの達成数マイルストーンに到達した時に通知",
  },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200",
        checked ? "bg-primary" : "bg-muted",
      )}
    >
      <span
        className={cn(
          "inline-block size-4 rounded-full bg-white shadow transition-transform duration-200",
          checked ? "translate-x-6" : "translate-x-1",
        )}
      />
    </button>
  );
}

function ToggleRow({
  item,
  checked,
  onChange,
}: {
  item: ToggleItem;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">{item.label}</span>
        <span className="text-muted-foreground text-xs">{item.description}</span>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

export function NotificationSettings() {
  const [emailToggles, setEmailToggles] = useState<Record<string, boolean>>({
    email_weekly: false,
    email_reminder: true,
    email_streak: true,
  });
  const [pushToggles, setPushToggles] = useState<Record<string, boolean>>({
    push_daily: true,
    push_milestone: true,
  });

  const handleSave = () => {
    toast.success("通知設定を保存しました");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="border-border bg-card rounded-xl border">
        <div className="border-border border-b px-4 py-4 sm:px-6">
          <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <PiBellDuotone className="text-muted-foreground size-4" />
            メール通知
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">登録メールアドレスへの通知設定</p>
        </div>
        <div className="divide-border divide-y px-6">
          {EMAIL_ITEMS.map((item) => (
            <ToggleRow
              key={item.id}
              item={item}
              checked={emailToggles[item.id] ?? false}
              onChange={(v) => setEmailToggles((prev) => ({ ...prev, [item.id]: v }))}
            />
          ))}
        </div>
      </div>

      <div className="border-border bg-card rounded-xl border">
        <div className="border-border border-b px-4 py-4 sm:px-6">
          <h3 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <PiBellDuotone className="text-muted-foreground size-4" />
            プッシュ通知
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">
            アプリ内・ブラウザプッシュ通知の設定
          </p>
        </div>
        <div className="divide-border divide-y px-6">
          {PUSH_ITEMS.map((item) => (
            <ToggleRow
              key={item.id}
              item={item}
              checked={pushToggles[item.id] ?? false}
              onChange={(v) => setPushToggles((prev) => ({ ...prev, [item.id]: v }))}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave}>通知設定を保存</Button>
      </div>
    </div>
  );
}
