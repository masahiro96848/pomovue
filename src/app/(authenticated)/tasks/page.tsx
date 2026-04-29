import { TasksPageTemplate } from "@features/tasks/components/server/TasksPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "タスク",
};

export default function TasksPage() {
  return <TasksPageTemplate />;
}
