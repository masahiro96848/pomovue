import { OnboardingPageTemplate } from "@features/onboarding/components/server/OnboardingPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "オンボーディング",
};

export default function Page() {
  return <OnboardingPageTemplate />;
}
