import { GoalDetailContainer } from "../client/GoalDetail";

type Props = {
  goalId: string;
};

export function GoalDetailPageTemplate({ goalId }: Props) {
  return <GoalDetailContainer goalId={goalId} />;
}
