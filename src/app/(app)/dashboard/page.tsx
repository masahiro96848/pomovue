import { DashboardContent } from "@/features/dashboard/components/DashboardContent";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ダッシュボード",
};

export default function DashboardPage() {
  return <DashboardContent />;
}
