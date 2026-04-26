import { ReviewDetailPageTemplate } from "@features/reviews/detail/components/server/ReviewDetailPageTemplate";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "レビュー詳細",
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return <ReviewDetailPageTemplate id={id} />;
}
