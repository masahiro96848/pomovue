import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

async function handleResponse<T>(response: Response, fallbackMessage: string): Promise<T> {
  if (!response.ok) {
    await throwApiError(response, fallbackMessage);
  }
  const json = (await response.json()) as { data: T };
  return json.data;
}

export type SignupInput = {
  email: string;
  password: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export const signup = async (input: SignupInput) => {
  const response = await fetch(API_ROUTES.auth.signup, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return handleResponse<{ id: string; email: string }>(response, "サインアップに失敗しました");
};

export const login = async (input: LoginInput) => {
  const response = await fetch(API_ROUTES.auth.login, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return handleResponse<{ id: string; email: string }>(response, "ログインに失敗しました");
};

export const logout = async () => {
  const response = await fetch(API_ROUTES.auth.logout, {
    method: "POST",
  });
  return handleResponse<{ message: string }>(response, "ログアウトに失敗しました");
};
