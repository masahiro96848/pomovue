import { GoalsPage } from "@features/goals/GoalsPage";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ゴール",
};

export default function Page() {
  return <GoalsPage />;
}
