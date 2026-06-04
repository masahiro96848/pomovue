import { Outlet, redirect } from "react-router";

import { fetchSession } from "@external/auth/session";

// 認証不要エリア（login / signup）。認証済みなら認証エリアへ戻す。
// 未オンボーディングの場合は authedLoader が /onboarding へ再振り分けする。
export const guestLoader = async (): Promise<null> => {
  const session = await fetchSession();
  if (session) throw redirect("/tasks");
  return null;
};

export const GuestLayout = () => <Outlet />;
