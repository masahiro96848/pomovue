import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./sidebar";

import type { ReactNode } from "react";

// usePomodoroKeyboard / useServiceWorker は pomodoro-timer / push 通知の移行時に戻す。
export const AppLayout = ({ children }: { children: ReactNode }) => {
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
