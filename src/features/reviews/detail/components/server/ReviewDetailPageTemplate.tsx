import { WeeklyReviewDetailContainer } from "../client/WeeklyReviewDetail";

type Props = {
  id: string;
};

export function ReviewDetailPageTemplate({ id }: Props) {
  return <WeeklyReviewDetailContainer id={id} />;
}
