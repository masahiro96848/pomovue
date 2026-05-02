import { SignupPageTemplate } from "@features/auth/components/server";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "新規登録",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return <SignupPageTemplate oauthError={error === "oauth_exchange_failed"} />;
}
