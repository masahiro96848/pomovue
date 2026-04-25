import { WeeklyPlanningContent } from "@features/tasks/components/WeeklyPlanningContent";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ダッシュボード",
};

export default function DashboardPage() {
  return <WeeklyPlanningContent />;
}
