import { AppLayout } from "@shared/components/layouts/AppLayout";
import { AuthProvider } from "@shared/providers/AuthProvider";

import { InterruptionModal } from "@features/pomodoroTimer/components/InterruptionModal";
import { PomodoroCompletionModal } from "@features/pomodoroTimer/components/PomodoroCompletionModal";
import { PomodoroKeyboardHandler } from "@features/pomodoroTimer/components/PomodoroKeyboardHandler";
import { PomodoroTimer } from "@features/pomodoroTimer/components/PomodoroTimer";
import { PomodoroProvider } from "@features/pomodoroTimer/PomodoroContext";

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <PomodoroProvider>
        <PomodoroKeyboardHandler />
        <AppLayout headerRight={<PomodoroTimer />}>{children}</AppLayout>
        <PomodoroCompletionModal />
        <InterruptionModal />
      </PomodoroProvider>
    </AuthProvider>
  );
}
