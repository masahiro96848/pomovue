import { SignupFormContainer } from "@features/auth/components/client/SignupForm";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "新規登録",
};

export default function SignupPage() {
  return <SignupFormContainer />;
}
