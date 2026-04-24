const BASE_URL = process.env.TEST_BASE_URL ?? "http://localhost:3000";

type CreateRequestOptions = {
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  path: string;
  body?: Record<string, unknown>;
};

/**
 * テスト用の Request オブジェクトを作成する。
 * method と path は必須。body は任意。
 */
export function createRequest({ method, path, body }: CreateRequestOptions): Request {
  return new Request(`${BASE_URL}${path}`, {
    method,
    ...(body !== undefined && {
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
    }),
  });
}
