import { useParams } from "react-router";

import { GoalDetailPage } from "@/components/pages/goals/detail";

export const GoalDetail = () => {
  const { id } = useParams();
  return <GoalDetailPage id={id ?? ""} />;
};
