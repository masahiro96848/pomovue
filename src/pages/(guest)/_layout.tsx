import { Outlet } from "react-router";

// 認証不要エリア（login / signup）。
// 認証済みなら /tasks へ戻すガード（guestLoader）は次コミットで追加する。
export const GuestLayout = () => <Outlet />;
