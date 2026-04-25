import { AppLayout } from "@components/layouts/AppLayout";

import { InterruptionModal } from "@features/timer/components/InterruptionModal";
import { PomodoroCompletionModal } from "@features/timer/components/PomodoroCompletionModal";
import { PomodoroProvider } from "@features/timer/PomodoroContext";

import { AuthProvider } from "@providers/AuthProvider";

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
