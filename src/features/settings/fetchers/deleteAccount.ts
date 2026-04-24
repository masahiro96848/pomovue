import { API_ROUTES } from "@constants/api-routes";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export async function deleteAccount(): Promise<void> {
  const response = await fetch(API_ROUTES.settings.account, {
    method: "DELETE",
  });

  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
  }
}
