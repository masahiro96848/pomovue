import { useMutation, useQueryClient } from "@tanstack/react-query";

import { reviewKeys } from "@/components/pages/review/shared/queryKeys";

import { upsertReviewNote } from "../api/weeklyReviews";

export const useUpsertReviewNote = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: upsertReviewNote,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reviewKeys.weeks() }),
  });
};
