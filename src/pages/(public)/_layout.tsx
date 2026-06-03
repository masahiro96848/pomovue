import { Outlet } from "react-router";

// 完全公開エリア（LP / terms / privacy）。ガードなし。
export const PublicLayout = () => <Outlet />;
