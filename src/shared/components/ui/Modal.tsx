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
  sm: "md:w-sm",
  md: "md:w-md",
  lg: "md:w-lg",
  xl: "md:w-xl",
  "2xl": "md:w-2xl",
};

/**
 * レスポンシブモーダル。
 * - md 未満（モバイル/タブレット）: 画面下に吸着するボトムシート（全幅・角丸上のみ）
 * - md 以上（PC）: 中央配置のカード
 *
 * `<dialog>` 自体は画面全体（h-dvh / w-full・背景透過）に広げ、内側の flex ラッパーで
 * シートを下端（モバイル）/中央（PC）へ寄せる。`bottom: 0` で下端にアンカーする方式だと
 * 端末によってシート下端が画面最下部に届かず隙間が出る（その隙間に BottomNav が覗く）ため、
 * 画面いっぱいの箱の中で `justify-end` する形に統一して隙間をなくす。
 * `<dialog>` には display ユーティリティを付けない——付けると閉状態の UA `display:none` を
 * 上書きしてしまうため。ヘッダーとフッター（操作ボタン）は固定し、本文だけをスクロールさせる。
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

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      onCancel={onClose}
      className="m-0 h-dvh max-h-dvh w-full max-w-none bg-transparent p-0 backdrop:bg-black/40"
    >
      <div
        onClick={onClose}
        className="flex h-full w-full flex-col justify-end md:items-center md:justify-center"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "bg-card flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl shadow-lg",
            "animate-in fade-in-0 slide-in-from-bottom-full duration-300 ease-out",
            "md:max-h-[85dvh] md:max-w-[calc(100vw-2rem)] md:rounded-xl",
            "md:slide-in-from-bottom-0 md:zoom-in-95 md:duration-200",
            SIZE_CLASS[size],
          )}
        >
          <div className="flex flex-shrink-0 justify-center pt-3 pb-1 md:hidden" aria-hidden="true">
            <span className="bg-border h-1.5 w-10 rounded-full" />
          </div>
          <div className="border-border flex-shrink-0 border-b px-5 py-4 sm:px-6 sm:py-5">
            <h2 className="text-foreground text-base font-bold">{title}</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            <div className="px-5 py-5 sm:px-6">{children}</div>
          </div>
          {footer && (
            <div className="border-border bg-card flex flex-shrink-0 justify-end gap-3 border-t px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
              {footer}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
};
