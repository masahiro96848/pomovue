import { WeeklyReviewDetailContainer } from "../client/WeeklyReviewDetailContainer";

type Props = {
  id: string;
};

export function ReviewDetailPageTemplate({ id }: Props) {
  return <WeeklyReviewDetailContainer id={id} />;
}
