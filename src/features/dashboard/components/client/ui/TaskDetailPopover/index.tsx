"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PiMinusBold, PiNotePencilBold, PiXBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

import { DetailContent } from "./DetailContent";
import { DetailFooter } from "./DetailFooter";

import type { DashboardTask } from "../../../../types/dashboard";

type Props = {
  task: DashboardTask | null;
  open: boolean;
  onClose: () => void;
  onEdit: () => void;
  onToggleStatus: (taskId: string) => void;
  onDelete: (taskId: string) => void;
};

export function TaskDetailPopover({
  task,
  open,
  onClose,
  onEdit,
  onToggleStatus,
  onDelete,
}: Props) {
  const [mounted, setMounted] = useState<boolean>(false);
  const [visible, setVisible] = useState<boolean>(false);
  const [cachedTask, setCachedTask] = useState<DashboardTask | null>(null);

  // Cache task so content stays visible during close animation
  if (task !== null && task !== cachedTask) {
    setCachedTask(task);
  }
  const displayTask = task ?? cachedTask;

  // Mounted → visible (2-step for CSS transition)
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      document.body.style.overflow = "hidden";
    } else {
      setVisible(false);
      const timer = setTimeout(() => setMounted(false), 300);
      document.body.style.overflow = "";
      return () => clearTimeout(timer);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Escape to close
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!mounted || !displayTask) return null;

  return createPortal(
    <>
      {/* Overlay */}
      <div
        className={cn(
          "fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300",
          visible ? "opacity-100" : "opacity-0",
        )}
        onClick={onClose}
      />

      {/* Mobile: bottom sheet */}
      <div
        className={cn(
          "bg-card fixed inset-x-0 bottom-0 z-[70] flex max-h-[85dvh] flex-col rounded-t-2xl shadow-2xl",
          "transition-transform duration-300 ease-out",
          "sm:hidden",
          visible ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="flex justify-center pt-3 pb-1">
          <PiMinusBold className="text-muted-foreground/40 size-5" />
        </div>

        <div className="border-border flex items-center justify-between border-b px-5 pb-3">
          <h2 className="text-base font-bold">タスク詳細</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              className="text-muted-foreground hover:text-foreground hover:bg-muted flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors"
            >
              <PiNotePencilBold className="size-3.5" />
              編集
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-muted text-muted-foreground hover:text-foreground flex size-9 items-center justify-center rounded-full transition-colors"
            >
              <PiXBold className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <DetailContent task={displayTask} />
        </div>

        <DetailFooter
          task={displayTask}
          onClose={onClose}
          onToggleStatus={onToggleStatus}
          onDelete={onDelete}
        />

        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>

      {/* Desktop: side drawer from right */}
      <div
        className={cn(
          "bg-card fixed top-0 right-0 z-[70] hidden h-full w-full max-w-md flex-col shadow-2xl sm:flex",
          "transition-transform duration-300 ease-in-out",
          visible ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="border-border flex items-center justify-between border-b px-6 py-5">
          <h2 className="text-base font-bold">タスク詳細</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              className="text-muted-foreground hover:text-foreground hover:bg-muted flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition-colors"
            >
              <PiNotePencilBold className="size-4" />
              編集
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-8 items-center justify-center rounded-lg transition-colors"
            >
              <PiXBold className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-6">
          <DetailContent task={displayTask} />
        </div>

        <DetailFooter
          task={displayTask}
          onClose={onClose}
          onToggleStatus={onToggleStatus}
          onDelete={onDelete}
        />
      </div>
    </>,
    document.body,
  );
}
