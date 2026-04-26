import { SignupPageTemplate } from "@features/auth/components/server";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "新規登録",
};

export default function SignupPage() {
  return <SignupPageTemplate />;
}
