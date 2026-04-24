import { WeeklyReviewDetailPage } from "@features/reviews/WeeklyReviewDetailPage";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "レビュー詳細",
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return <WeeklyReviewDetailPage id={id} />;
}
