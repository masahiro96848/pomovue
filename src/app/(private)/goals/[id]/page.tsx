"use client";

import { use } from "react";

import { GoalDetailPage } from "@/features/goals/GoalDetailPage";

type Props = {
  params: Promise<{ id: string }>;
};

export default function GoalDetailRoute({ params }: Props) {
  const { id } = use(params);
  return <GoalDetailPage goalId={id} />;
}
