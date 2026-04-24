import { InsightsPage } from "@features/insights/InsightsPage";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "インサイト",
};

export default function Page() {
  return <InsightsPage />;
}
