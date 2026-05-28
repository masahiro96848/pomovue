import { TasksPageTemplate } from "@features/tasks/components/server/TasksPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "今日の予定",
};

export default function TasksPage() {
  return <TasksPageTemplate />;
}
