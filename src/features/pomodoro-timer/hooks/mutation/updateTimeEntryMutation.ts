import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { UpdateTimeEntryInput } from "@external/dto/time-entry/time-entry.dto";

export const updateTimeEntryMutation = async (
  id: string,
  input: UpdateTimeEntryInput,
): Promise<void> => {
  const response = await fetch(API_ROUTES.timeEntries.detail(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "記録の更新に失敗しました");
};
