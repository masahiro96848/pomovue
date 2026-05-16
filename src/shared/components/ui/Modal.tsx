"use client";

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
  overflowVisible?: boolean;
};

export const Modal = ({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
  autoFocus = true,
  overflowVisible = false,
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
        "open:animate-in open:fade-in-0 open:zoom-in-95 bg-card fixed top-1/2 left-1/2 m-0 -translate-x-1/2 -translate-y-1/2 rounded-xl border p-0 shadow-lg backdrop:bg-black/40",
        overflowVisible ? "overflow-visible" : "max-h-[85dvh]",
      )}
    >
      <div
        className={cn(
          "min-w-[calc(100vw-2rem)] sm:min-w-0",
          { sm: "sm:w-sm", md: "sm:w-md", lg: "sm:w-lg", xl: "sm:w-xl", "2xl": "sm:w-2xl" }[size],
        )}
      >
        <div className="border-border border-b px-6 py-5">
          <h2 className="text-foreground text-base font-bold">{title}</h2>
        </div>
        <div className={cn(overflowVisible ? "overflow-visible" : "overflow-y-auto", "px-6 py-6")}>
          {children}
        </div>
        {footer && (
          <div className="border-border flex justify-end gap-3 border-t px-6 py-4">{footer}</div>
        )}
      </div>
    </dialog>
  );
};
