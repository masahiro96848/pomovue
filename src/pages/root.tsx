import { Outlet } from "react-router";

import { AuthProvider } from "@shared/providers/AuthProvider";

// 全ルートの最上位レイアウト。
// AuthProvider を RouterProvider の内側（root route の element）に置くことで、
// AuthProvider 内の useNavigate（router フック）を利用可能にする。
export const RootLayout = () => (
  <AuthProvider>
    <Outlet />
  </AuthProvider>
);
