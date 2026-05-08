import { AppLayout } from "@shared/components/layouts/AppLayout";
import { AuthProvider } from "@shared/providers/AuthProvider";

import { InterruptionModal } from "@features/pomodoro-timer/components/ui/InterruptionModal";
import { PomodoroCompletionModal } from "@features/pomodoro-timer/components/ui/PomodoroCompletionModal";
import { PomodoroProvider } from "@features/pomodoro-timer/context/PomodoroProvider";

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <PomodoroProvider>
        <AppLayout>{children}</AppLayout>
        <PomodoroCompletionModal />
        <InterruptionModal />
      </PomodoroProvider>
    </AuthProvider>
  );
}
