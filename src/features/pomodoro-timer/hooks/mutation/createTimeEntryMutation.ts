import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { CreateTimeEntryInput } from "@external/dto/time-entry/time-entry.dto";

export const createTimeEntryMutation = async (input: CreateTimeEntryInput): Promise<void> => {
  const response = await fetch(API_ROUTES.timeEntries.list, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "タイムエントリの作成に失敗しました");
};
