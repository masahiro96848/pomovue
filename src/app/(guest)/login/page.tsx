import { LoginFormContainer } from "@features/auth/components/client/LoginForm";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ログイン",
};

export default function LoginPage() {
  return <LoginFormContainer />;
}
