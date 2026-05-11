import { ReviewsPageTemplate } from "@features/reviews/components/server/ReviewsPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "週次振り返り",
};

export default function Page() {
  return <ReviewsPageTemplate />;
}
