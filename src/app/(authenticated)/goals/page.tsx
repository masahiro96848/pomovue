import { GoalsPageTemplate } from "@features/goals/list/components/server/GoalsPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ゴール",
};

export default function Page() {
  return <GoalsPageTemplate />;
}
