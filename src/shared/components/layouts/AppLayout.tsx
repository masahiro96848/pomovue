"use client";

import { useState } from "react";
import { PiListBold } from "react-icons/pi";

import { BrandLogo } from "@shared/components/shared/BrandLogo";

// eslint-disable-next-line boundaries/dependencies -- タイマーはレイアウトに常駐するため例外的に許可
import { PomodoroTimer } from "@features/pomodoroTimer/components/PomodoroTimer";
// eslint-disable-next-line boundaries/dependencies -- タイマーはレイアウトに常駐するため例外的に許可
import { usePomodoroKeyboard } from "@features/pomodoroTimer/hooks/usePomodoroKeyboard";

import { Sidebar } from "./Sidebar";

export const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  usePomodoroKeyboard();

  return (
    <div className="flex h-dvh overflow-hidden">
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <Sidebar isMobileOpen={isMobileOpen} onMobileClose={() => setIsMobileOpen(false)} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="border-border bg-card flex h-14 shrink-0 items-center border-b px-4">
          <div className="flex items-center gap-3 md:hidden">
            <button
              onClick={() => setIsMobileOpen(true)}
              className="text-muted-foreground hover:bg-muted flex size-9 items-center justify-center rounded-lg transition-colors"
              aria-label="メニューを開く"
            >
              <PiListBold className="size-5" />
            </button>
            <BrandLogo asLink size="sm" accent="primary" />
          </div>
          <div className="ml-auto">
            <PomodoroTimer />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
};
