import { Outlet, redirect } from "react-router";

import { fetchSession } from "@external/auth/session";

// 認証必須・AppLayout なしエリア（onboarding）。
// 未認証は /login、オンボーディング完了済みは /tasks へ戻す。
export const onboardingLoader = async (): Promise<null> => {
  const session = await fetchSession();
  if (!session) throw redirect("/login");
  if (session.user.onboardedAt) throw redirect("/tasks");
  return null;
};

export const OnboardingLayout = () => <Outlet />;
