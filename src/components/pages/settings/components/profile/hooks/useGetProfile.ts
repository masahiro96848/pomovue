import { useQuery } from "@tanstack/react-query";

import { settingsKeys } from "@/components/pages/settings/shared/queryKeys";

import { fetchProfile } from "../api/settings";

export const useGetProfile = () =>
  useQuery({ queryKey: settingsKeys.profile(), queryFn: fetchProfile });
