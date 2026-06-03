import { Outlet, redirect } from "react-router";

import { fetchSession } from "@external/auth/session";

// 認証必須・AppLayout なしエリア（onboarding）。
// オンボーディング画面（#435）が未実装のため一時的に常にリダイレクトする:
// 未認証は /login、認証済みは（未/完了問わず）/tasks へ。#435 実装時に分岐を戻す。
export const onboardingLoader = async (): Promise<null> => {
  const session = await fetchSession();
  if (!session) throw redirect("/login");
  throw redirect("/tasks");
};

export const OnboardingLayout = () => <Outlet />;
