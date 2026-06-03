import { Outlet, redirect } from "react-router";

import { fetchSession } from "@external/auth/session";
import { AppLayout } from "@shared/components/layouts/AppLayout";

// 認証必須エリアのガード。未認証は /login へ。
// 最終的な認可は API 層（Hono auth middleware）が担保し、loader は UX 上の振り分けを担う。
// NOTE: オンボーディング画面（#435）が未実装のため、未オンボーディングのゲートは
// 一時的に無効化している（placeholder で詰まるのを避ける）。#435 実装時に復活させる。
export const authedLoader = async (): Promise<null> => {
  const session = await fetchSession();
  if (!session) throw redirect("/login");
  return null;
};

export const AuthedLayout = () => (
  <AppLayout>
    <Outlet />
  </AppLayout>
);
