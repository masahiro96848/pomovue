import { LoginPageTemplate } from "@features/auth/components/server";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ログイン",
};

export default function LoginPage() {
  return <LoginPageTemplate />;
}
