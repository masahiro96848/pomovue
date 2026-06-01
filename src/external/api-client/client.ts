import createClient from "openapi-fetch";

import type { paths } from "./generated/types";

// api-spec/openapi.yaml から生成した型で型付けした openapi-fetch インスタンス。
// Web は Cookie 認証なので credentials: "include" で送信する。
export const apiClient = createClient<paths>({
  baseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:8787",
  credentials: "include",
});
