import { LoginPageTemplate } from "@features/auth/components/server";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ログイン",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return <LoginPageTemplate oauthError={error === "oauth_exchange_failed"} />;
}
