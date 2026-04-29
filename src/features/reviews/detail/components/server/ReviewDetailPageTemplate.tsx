import { FeatureGateGuard } from "@shared/components/shared/FeatureGateGuard";

import { WeeklyReviewDetailContainer } from "../client/WeeklyReviewDetailContainer";

type Props = {
  id: string;
};

export function ReviewDetailPageTemplate({ id }: Props) {
  return (
    <FeatureGateGuard featureKey="reviews">
      <WeeklyReviewDetailContainer id={id} />
    </FeatureGateGuard>
  );
}
