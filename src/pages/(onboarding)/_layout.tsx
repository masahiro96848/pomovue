import { Outlet } from "react-router";

// 認証必須・AppLayout なしエリア（onboarding）。
// ガード（onboardingLoader）は次コミットで追加する。
export const OnboardingLayout = () => <Outlet />;
