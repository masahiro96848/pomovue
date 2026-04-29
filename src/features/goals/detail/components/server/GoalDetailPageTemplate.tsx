import { FeatureGateGuard } from "@shared/components/shared/FeatureGateGuard";

import { GoalDetailContainer } from "../client/GoalDetailContainer";

type Props = {
  goalId: string;
};

export function GoalDetailPageTemplate({ goalId }: Props) {
  return (
    <FeatureGateGuard featureKey="goals">
      <GoalDetailContainer goalId={goalId} />
    </FeatureGateGuard>
  );
}
