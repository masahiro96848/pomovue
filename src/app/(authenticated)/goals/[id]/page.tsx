"use client";

import { use } from "react";

import { GoalDetailPageTemplate } from "@features/goals/detail/components/server/GoalDetailPageTemplate";

type Props = {
  params: Promise<{ id: string }>;
};

export default function GoalDetailRoute({ params }: Props) {
  const { id } = use(params);
  return <GoalDetailPageTemplate goalId={id} />;
}
