"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { PiXBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  hideHeader?: boolean;
};

const LG_BREAKPOINT = 1024;
const MOBILE_QUERY = `(max-width: ${LG_BREAKPOINT - 1}px)`;

const subscribeMobile = (callback: () => void): (() => void) => {
  const mql = window.matchMedia(MOBILE_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
};

const getSnapshotMobile = (): boolean => window.matchMedia(MOBILE_QUERY).matches;

const getServerSnapshotMobile = (): boolean => false;

const useIsMobile = (): boolean =>
  useSyncExternalStore(subscribeMobile, getSnapshotMobile, getServerSnapshotMobile);

export const Drawer = ({ open, onClose, title, children, footer, hideHeader = false }: Props) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // タッチスワイプで下方向に閉じる（モバイルのみ）
  const touchStartY = useRef<number>(0);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartY.current = e.touches[0]!.clientY;
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const diff = e.changedTouches[0]!.clientY - touchStartY.current;
      if (diff > 80) onClose();
    },
    [onClose],
  );

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onTouchStart={isMobile ? handleTouchStart : undefined}
        onTouchEnd={isMobile ? handleTouchEnd : undefined}
        className={cn(
          "bg-card fixed z-50 flex flex-col shadow-xl transition-transform duration-300 ease-out",
          isMobile
            ? "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-2xl"
            : "top-0 right-0 h-full w-full max-w-md",
          isMobile
            ? open
              ? "translate-y-0"
              : "translate-y-full"
            : open
              ? "translate-x-0"
              : "translate-x-full",
        )}
      >
        {/* Drag handle (mobile) */}
        {isMobile && (
          <div className="flex justify-center pt-3 pb-1">
            <div className="bg-muted-foreground/30 h-1 w-10 rounded-full" />
          </div>
        )}

        {/* Header */}
        {!hideHeader && (
          <div className="border-border flex items-center justify-between border-b px-5 py-4">
            <h2 className="text-foreground text-base font-bold">{title}</h2>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-10 items-center justify-center rounded-lg transition-colors"
              aria-label="閉じる"
            >
              <PiXBold className="size-4" />
            </button>
          </div>
        )}

        {/* Content */}
        <div
          className={cn(
            "flex-1 overflow-y-auto px-5 py-5",
            isMobile && !footer && "pb-[env(safe-area-inset-bottom)]",
          )}
        >
          {children}
        </div>

        {/* Footer（操作ボタンを固定。スクロールせず常に画面下に残す） */}
        {footer && (
          <div className="border-border bg-card flex-shrink-0 border-t px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </>
  );
};
