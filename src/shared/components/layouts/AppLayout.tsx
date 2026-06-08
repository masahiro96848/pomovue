import { useServiceWorker } from "@shared/hooks/useServiceWorker";
import {
  InterruptionModal,
  PomodoroCompletionModal,
  PomodoroProvider,
  usePomodoroKeyboard,
} from "@shared/pomodoro";

import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./sidebar";

import type { ReactNode } from "react";

const AppLayoutBody = ({ children }: { children: ReactNode }) => {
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

export const AppLayout = ({ children }: { children: ReactNode }) => {
  return (
    <PomodoroProvider>
      <AppLayoutBody>{children}</AppLayoutBody>
      <PomodoroCompletionModal />
      <InterruptionModal />
    </PomodoroProvider>
  );
};
