import { AppLayout } from "@shared/components/layouts/AppLayout";
import { AuthProvider } from "@shared/providers/AuthProvider";

import { InterruptionModal } from "@features/timer/components/InterruptionModal";
import { PomodoroCompletionModal } from "@features/timer/components/PomodoroCompletionModal";
import { PomodoroProvider } from "@features/timer/PomodoroContext";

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
