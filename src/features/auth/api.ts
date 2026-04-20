import { api } from "@/lib/client";
import { toUser, type User, type UserApiResponse } from "@/types/user";

const AUTH = "/api/v1/auth";

export type SignupInput = {
  email: string;
  password: string;
  passwordConfirmation: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

type AuthApiResponse = {
  user: UserApiResponse;
};

export type AuthResponse = {
  user: User;
};

export const signup = async (input: SignupInput): Promise<AuthResponse> => {
  const data = await api.post<AuthApiResponse>(`${AUTH}/sign_up`, {
    user: {
      email: input.email,
      password: input.password,
      password_confirmation: input.passwordConfirmation,
    },
  });
  return { user: toUser(data.user) };
};

export const login = async (input: LoginInput): Promise<AuthResponse> => {
  const data = await api.post<AuthApiResponse>(`${AUTH}/sign_in`, {
    user: {
      email: input.email,
      password: input.password,
    },
  });
  return { user: toUser(data.user) };
};

export const getMe = async (): Promise<AuthResponse> => {
  const data = await api.get<{ user: UserApiResponse }>("/api/v1/me");
  return { user: toUser(data.user) };
};

export const logout = async (): Promise<void> => {
  await api.delete(`${AUTH}/sign_out`);
};
