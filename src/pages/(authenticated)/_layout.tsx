import { Outlet } from "react-router";

// 認証必須エリア。
// 認証ガード（authedLoader）と AppLayout（Sidebar 等）は後続コミットで追加する。
export const AuthedLayout = () => <Outlet />;
