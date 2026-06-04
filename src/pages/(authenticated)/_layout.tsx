import { Outlet, redirect } from "react-router";

import { fetchSession } from "@external/auth/session";
import { AppLayout } from "@shared/components/layouts/AppLayout";

// 認証必須エリアのガード。未認証は /login、未オンボーディング（onboardedAt なし）は
// /onboarding へ振り分ける。最終的な認可は API 層（Hono auth middleware）が担保し、
// loader は UX 上の振り分けを担う。
export const authedLoader = async (): Promise<null> => {
  const session = await fetchSession();
  if (!session) throw redirect("/login");
  if (!session.user.onboardedAt) throw redirect("/onboarding");
  return null;
};

export const AuthedLayout = () => (
  <AppLayout>
    <Outlet />
  </AppLayout>
);
