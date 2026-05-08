"use client";

import { useState } from "react";

import { usePomodoroKeyboard } from "@features/pomodoro-timer/hooks/usePomodoroKeyboard";
import { useServiceWorker } from "@shared/hooks/useServiceWorker";

import { AppHeader } from "./AppHeader";
import { Sidebar } from "./sidebar";

export const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  usePomodoroKeyboard();
  useServiceWorker();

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
        <AppHeader onMobileMenuOpen={() => setIsMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
};
