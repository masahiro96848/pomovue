import createClient from "openapi-fetch";

import type { paths } from "./generated/types";

// api-spec/openapi.yaml から生成した型で型付けした openapi-fetch インスタンス。
// Web は Cookie 認証なので credentials: "include" で送信する。
// dev は Vite proxy（/api → :8787）経由の同一オリジンで叩く（baseUrl 未指定）。
// 別オリジン API を指す VITE_API_URL は本番ビルド時のみ採用し、dev に残った
// VITE_API_URL でクロスオリジン CORS に弾かれるのを防ぐ（auth client と同じ方針）。
export const apiClient = createClient<paths>({
  baseUrl: import.meta.env.DEV ? undefined : import.meta.env.VITE_API_URL,
  credentials: "include",
});
