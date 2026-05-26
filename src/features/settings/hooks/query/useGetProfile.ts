"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import { useQuery } from "@shared/hooks/useQuery";

export type Profile = {
  id: string;
  email: string;
  name: string;
  timezone: string;
  weeklyPomodoroGoal: number | null;
  createdAt: string;
};

const INITIAL: Profile | null = null;

const fetchProfile = async (): Promise<Profile | null> => {
  const response = await fetch(API_ROUTES.settings.profile, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) await throwApiError(response, "プロフィールの取得に失敗しました");
  const json = (await response.json()) as { data: Profile };
  return json.data;
};

export const useGetProfile = () => {
  const fetcher = useCallback(() => fetchProfile(), []);
  return useQuery<Profile | null>({ fetcher, initialData: INITIAL });
};
