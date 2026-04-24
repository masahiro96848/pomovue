import { WeeklyReviewsPage } from "@features/reviews/WeeklyReviewsPage";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "週次レビュー",
};

export default function Page() {
  return <WeeklyReviewsPage />;
}
