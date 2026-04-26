import { ReviewsPageTemplate } from "@features/reviews/list/components/server/ReviewsPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "週次レビュー",
};

export default function Page() {
  return <ReviewsPageTemplate />;
}
