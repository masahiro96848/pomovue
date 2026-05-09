"use client";

import { usePomodoroKeyboard } from "@features/pomodoro-timer/hooks/usePomodoroKeyboard";
import { useServiceWorker } from "@shared/hooks/useServiceWorker";

import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./sidebar";

export const AppLayout = ({ children }: { children: React.ReactNode }) => {
  usePomodoroKeyboard();
  useServiceWorker();

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar />

      <div className="flex flex-1 flex-col overflow-hidden">
        <AppHeader />
        <main className="flex-1 overflow-y-auto pb-14 md:pb-0">{children}</main>
      </div>

      <BottomNav />
    </div>
  );
};
