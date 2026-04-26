import { GoalDetailContainer } from "../client/GoalDetailContainer";

type Props = {
  goalId: string;
};

export function GoalDetailPageTemplate({ goalId }: Props) {
  return <GoalDetailContainer goalId={goalId} />;
}
