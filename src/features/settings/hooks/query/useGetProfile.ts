"use client";

import { useCallback } from "react";

import { useQuery } from "@shared/hooks/useQuery";

import { fetchProfile } from "../../api/settings";

import type { Profile } from "../../api/settings";

export type { Profile } from "../../api/settings";

export const useGetProfile = () => {
  const fetcher = useCallback((): Promise<Profile | null> => fetchProfile(), []);
  return useQuery<Profile | null>({ fetcher, initialData: null });
};
