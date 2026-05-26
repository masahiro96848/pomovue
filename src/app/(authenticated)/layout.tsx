import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { prisma } from "@external/client/db/prisma";
import { createClient } from "@external/client/supabase/server";

import { AppLayout } from "@shared/components/layouts/AppLayout";
import { AuthProvider } from "@shared/providers/AuthProvider";

import { InterruptionModal } from "@features/pomodoro-timer/components/ui/InterruptionModal";
import { PomodoroCompletionModal } from "@features/pomodoro-timer/components/ui/PomodoroCompletionModal";
import { PomodoroProvider } from "@features/pomodoro-timer/context/PomodoroProvider";

export default async function AppGroupLayout({ children }: { children: React.ReactNode }) {
  // middleware で認証チェック済みだが、onboardedAt 判定のため User を再取得する
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { onboardedAt: true },
  });

  const pathname = (await headers()).get("x-pathname") ?? "";
  const isOnboardingPage = pathname.startsWith("/onboarding");

  // 未完了 + 通常ページ → /onboarding へ
  if (!dbUser?.onboardedAt && !isOnboardingPage) {
    redirect("/onboarding");
  }

  // 完了済 + /onboarding 訪問 → /tasks へ
  if (dbUser?.onboardedAt && isOnboardingPage) {
    redirect("/tasks");
  }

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
