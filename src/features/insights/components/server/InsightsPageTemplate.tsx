import { FeatureGateGuard } from "@shared/components/shared/FeatureGateGuard";

import { InsightsDashboardContainer } from "../client/InsightsDashboardContainer";

export function InsightsPageTemplate() {
  return (
    <FeatureGateGuard>
      <InsightsDashboardContainer />
    </FeatureGateGuard>
  );
}
