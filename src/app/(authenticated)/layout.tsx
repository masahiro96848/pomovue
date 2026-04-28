import { AppLayout } from "@shared/components/layouts/AppLayout";
import { AuthProvider } from "@shared/providers/AuthProvider";
import { FeatureGateProvider } from "@shared/providers/FeatureGateProvider";

import { InterruptionModal } from "@features/pomodoroTimer/components/client/InterruptionModal";
import { PomodoroCompletionModal } from "@features/pomodoroTimer/components/client/PomodoroCompletionModal";
import { PomodoroProvider } from "@features/pomodoroTimer/context/PomodoroProvider";

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <FeatureGateProvider>
        <PomodoroProvider>
          <AppLayout>{children}</AppLayout>
          <PomodoroCompletionModal />
          <InterruptionModal />
        </PomodoroProvider>
      </FeatureGateProvider>
    </AuthProvider>
  );
}
