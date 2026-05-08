"use client";

import { useCallback } from "react";

import { API_ROUTES } from "@constants/api-routes";

import { throwApiError } from "@lib/api-client";

export const useLogin = () => {
  const execute = useCallback(async (input: { email: string; password: string }) => {
    const response = await fetch(API_ROUTES.auth.login, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok)
      await throwApiError(response, "ログインに失敗しました", {
        skipAuthRedirect: true,
      });
  }, []);

  return { execute };
};
