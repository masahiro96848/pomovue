import { ReviewCard } from "./ReviewCard";

import type { WeeklyReview } from "../../types/review";

type MonthSectionProps = {
  label: string;
  reviews: WeeklyReview[];
};

export const MonthSection = ({ label, reviews }: MonthSectionProps) => {
  return (
    <div>
      <h2 className="text-muted-foreground mb-2 text-xs font-semibold tracking-wide uppercase">
        {label}
      </h2>
      <ul className="border-border bg-card divide-border flex flex-col divide-y rounded-xl border">
        {reviews.map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </ul>
    </div>
  );
};
