import { FeatureGateGuard } from "@shared/components/shared/FeatureGateGuard";

import { GoalsListContainer } from "../client/GoalsListContainer";

export function GoalsPageTemplate() {
  return (
    <FeatureGateGuard featureKey="goals">
      <GoalsListContainer />
    </FeatureGateGuard>
  );
}
