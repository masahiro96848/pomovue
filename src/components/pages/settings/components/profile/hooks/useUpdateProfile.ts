import { useMutation, useQueryClient } from "@tanstack/react-query";

import { settingsKeys } from "@/components/pages/settings/shared/queryKeys";

import { updateProfile } from "../api/settings";

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: settingsKeys.profile() }),
  });
};
