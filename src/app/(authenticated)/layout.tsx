import { AppLayout } from "@shared/components/layouts/AppLayout";
import { AuthProvider } from "@shared/providers/AuthProvider";

import { InterruptionModal } from "@features/pomodoroTimer/components/client/InterruptionModal";
import { PomodoroCompletionModal } from "@features/pomodoroTimer/components/client/PomodoroCompletionModal";
import { PomodoroProvider } from "@features/pomodoroTimer/context/PomodoroProvider";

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
