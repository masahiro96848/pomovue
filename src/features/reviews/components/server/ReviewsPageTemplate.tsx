import { Suspense } from "react";

import { PageLoading } from "@shared/components/shared/PageLoading";

import { WeeklyReviewContainer } from "../client/WeeklyReviewContainer";

export function ReviewsPageTemplate() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          <PageLoading />
        </div>
      }
    >
      <WeeklyReviewContainer />
    </Suspense>
  );
}
