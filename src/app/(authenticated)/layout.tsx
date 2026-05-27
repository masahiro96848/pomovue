import { headers } from "next/headers";

import { AppLayout } from "@shared/components/layouts/AppLayout";
import { AuthProvider } from "@shared/providers/AuthProvider";

import { InterruptionModal } from "@features/pomodoro-timer/components/ui/InterruptionModal";
import { PomodoroCompletionModal } from "@features/pomodoro-timer/components/ui/PomodoroCompletionModal";
import { PomodoroProvider } from "@features/pomodoro-timer/context/PomodoroProvider";

// 認証チェック・onboardedAt によるリダイレクトは middleware で完結する。
// この Layout は pathname に応じて AppLayout の有無を切替えるだけのシンプルな構造。
export default async function AppGroupLayout({ children }: { children: React.ReactNode }) {
  const pathname = (await headers()).get("x-pathname") ?? "";
  const isOnboardingPage = pathname.startsWith("/onboarding");

  // /onboarding はヘッダー/サイドバーなしの全画面表示。PomodoroProvider も不要。
  if (isOnboardingPage) {
    return <AuthProvider>{children}</AuthProvider>;
  }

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
