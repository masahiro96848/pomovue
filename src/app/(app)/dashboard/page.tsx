import type { Metadata } from "next";

import { DashboardContent } from "@/features/dashboard/components/DashboardContent";

export const metadata: Metadata = {
  title: "ダッシュボード",
};

export default function DashboardPage() {
  return <DashboardContent />;
}
