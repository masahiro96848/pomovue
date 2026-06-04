import { useEffect, useRef } from "react";

import { cn } from "@shared/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  autoFocus?: boolean;
};

const SIZE_CLASS: Record<NonNullable<Props["size"]>, string> = {
  sm: "sm:w-sm",
  md: "sm:w-md",
  lg: "sm:w-lg",
  xl: "sm:w-xl",
  "2xl": "sm:w-2xl",
};

/**
 * レスポンシブモーダル。
 * - モバイル: 画面下に吸着するボトムシート（全幅・角丸上のみ）
 * - sm 以上: 中央配置のカード
 * いずれもヘッダー/フッターを固定し、本文だけをスクロールさせる（縦長フォームでも
 * 送信ボタンが画面外へ消えない）。`<dialog>` には display ユーティリティを付けない
 * ——付けると閉状態の UA `display:none` を上書きしてしまうため、内側 div を flex にする。
 */
export const Modal = ({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
  autoFocus = true,
}: Props) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      dialog.showModal();
      if (!autoFocus) {
        dialog.focus();
      }
    } else {
      dialog.close();
    }
  }, [open, autoFocus]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={onClose}
      onClick={handleBackdropClick}
      className={cn(
        "bg-card fixed m-0 w-full max-w-none overflow-hidden p-0 shadow-lg backdrop:bg-black/40",
        "inset-x-0 bottom-0 rounded-t-2xl",
        "open:animate-in open:fade-in-0 open:slide-in-from-bottom-4",
        "sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl",
        "sm:open:slide-in-from-bottom-0 sm:open:zoom-in-95",
        SIZE_CLASS[size],
      )}
    >
      <div className="flex max-h-[90dvh] flex-col sm:max-h-[85dvh]">
        <div className="border-border flex-shrink-0 border-b px-5 py-4 sm:px-6 sm:py-5">
          <h2 className="text-foreground text-base font-bold">{title}</h2>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="border-border flex flex-shrink-0 justify-end gap-3 border-t px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
};
