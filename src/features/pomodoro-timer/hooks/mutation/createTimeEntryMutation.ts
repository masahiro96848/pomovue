import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

import type { CreateTimeEntryInput } from "@external/dto/time-entry/time-entry.dto";

export const createTimeEntryMutation = async (input: CreateTimeEntryInput): Promise<string> => {
  const response = await fetch(API_ROUTES.timeEntries.list, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await throwApiError(response, "記録の作成に失敗しました");
  const json = (await response.json()) as { data: { id: string } };
  return json.data.id;
};
