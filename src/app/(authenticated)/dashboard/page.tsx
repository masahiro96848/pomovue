import { DashboardPageTemplate } from "@features/tasks/components/server/DashboardPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ダッシュボード",
};

export default function DashboardPage() {
  return <DashboardPageTemplate />;
}
