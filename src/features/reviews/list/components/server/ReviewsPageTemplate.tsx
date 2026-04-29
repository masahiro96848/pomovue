import { FeatureGateGuard } from "@shared/components/shared/FeatureGateGuard";

import { WeeklyReviewsListContainer } from "../client/WeeklyReviewsListContainer";

export function ReviewsPageTemplate() {
  return (
    <FeatureGateGuard featureKey="reviews">
      <WeeklyReviewsListContainer />
    </FeatureGateGuard>
  );
}
