import { API_ROUTES } from "@constants/api-routes";

import type { ApplyFrom } from "@external/dto/settings/settings.dto";

import { throwApiError } from "@lib/api-client";

export type Profile = {
  id: string;
  email: string;
  name: string;
  timezone: string;
  weeklyPomodoroGoal: number | null;
  createdAt: string;
};

export type UpdateProfileInput = {
  name: string;
};

export type UpdatePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

export type UpdateWeeklyGoalInput = {
  weeklyPomodoroGoal: number;
  applyFrom?: ApplyFrom;
};

export const fetchProfile = async (): Promise<Profile> => {
  const response = await fetch(API_ROUTES.settings.profile, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) await throwApiError(response, "プロフィールの取得に失敗しました");
  const json = (await response.json()) as { data: Profile };
  return json.data;
};

export const updateProfile = async (input: UpdateProfileInput): Promise<void> => {
  const response = await fetch(API_ROUTES.settings.profile, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "プロフィールの更新に失敗しました");
};

export const updatePassword = async (input: UpdatePasswordInput): Promise<void> => {
  const response = await fetch(API_ROUTES.settings.password, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "パスワードの更新に失敗しました");
};

export const deleteAccount = async (): Promise<void> => {
  const response = await fetch(API_ROUTES.settings.account, {
    method: "DELETE",
  });
  if (!response.ok) await throwApiError(response, "アカウントの削除に失敗しました");
};

export const updateWeeklyGoal = async (input: UpdateWeeklyGoalInput): Promise<void> => {
  const response = await fetch(API_ROUTES.settings.weeklyGoal, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "週間目標の更新に失敗しました");
};
