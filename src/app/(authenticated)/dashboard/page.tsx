import { DashboardPageTemplate } from "@features/dashboard/components/server/DashboardPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ダッシュボード",
};

export default function DashboardPage() {
  return <DashboardPageTemplate />;
}
