import { API_ROUTES } from "@constants/api-routes";

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = (await response.json()) as ApiErrorResponse;
    throw new Error(body.error.message);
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
  return handleResponse<{ id: string; email: string }>(response);
};

export const login = async (input: LoginInput) => {
  const response = await fetch(API_ROUTES.auth.login, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return handleResponse<{ id: string; email: string }>(response);
};

export const logout = async () => {
  const response = await fetch(API_ROUTES.auth.logout, {
    method: "POST",
  });
  return handleResponse<{ message: string }>(response);
};
