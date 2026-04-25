"use client";

import { useState } from "react";
import { PiListBold } from "react-icons/pi";

import { BrandLogo } from "@components/shared/BrandLogo";

import { PomodoroTimer } from "@features/timer/components/PomodoroTimer";
import { usePomodoroKeyboard } from "@features/timer/hooks/usePomodoroKeyboard";

import { Sidebar } from "./Sidebar";

export const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  usePomodoroKeyboard();

  return (
    <div className="flex h-screen overflow-hidden">
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <Sidebar isMobileOpen={isMobileOpen} onMobileClose={() => setIsMobileOpen(false)} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="border-border bg-card flex h-14 shrink-0 items-center justify-between border-b px-4">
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
          <div className="hidden md:block" />
          <PomodoroTimer />
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
};
