import { InsightsPageTemplate } from "@features/insights/components/server/InsightsPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "インサイト",
};

export default function Page() {
  return <InsightsPageTemplate />;
}
