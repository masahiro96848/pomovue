// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { FcmCredentials } from "./types";

// ── WebCrypto を使うため node 環境で実行する（jsdom では subtle が無い場合がある）──

let creds: FcmCredentials;
let publicKey: CryptoKey;

const base64UrlToBytes = (value: string): Uint8Array => {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

const decodeJwtPart = (part: string): Record<string, unknown> =>
  JSON.parse(new TextDecoder().decode(base64UrlToBytes(part))) as Record<string, unknown>;

const exportPrivateKeyPem = async (key: CryptoKey): Promise<string> => {
  const pkcs8 = (await crypto.subtle.exportKey("pkcs8", key)) as ArrayBuffer;
  const base64 = btoa(String.fromCharCode(...new Uint8Array(pkcs8)));
  const lines = base64.match(/.{1,64}/g)?.join("\n") ?? base64;
  return `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----\n`;
};

const mockTokenResponse = (body: unknown, ok = true, status = 200) =>
  vi.fn().mockResolvedValue({
    ok,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });

beforeAll(async () => {
  const keyPair = (await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  publicKey = keyPair.publicKey;
  creds = {
    projectId: "growvie-test",
    clientEmail: "fcm@growvie-test.iam.gserviceaccount.com",
    privateKey: await exportPrivateKeyPem(keyPair.privateKey),
  };
});

beforeEach(() => {
  // モジュールスコープの token キャッシュをテストごとにリセットする
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const NOW = Date.parse("2026-06-05T10:00:00.000Z");

describe("getFcmAccessToken", () => {
  it("署名済み JWT を token エンドポイントに送り access_token を返す", async () => {
    const fetchMock = mockTokenResponse({ access_token: "access-1", expires_in: 3600 });
    vi.stubGlobal("fetch", fetchMock);

    const { getFcmAccessToken } = await import("./access-token");
    const token = await getFcmAccessToken(creds, NOW);

    expect(token).toBe("access-1");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(TOKEN_URL);
    const params = new URLSearchParams(init.body as string);
    expect(params.get("grant_type")).toBe("urn:ietf:params:oauth:grant-type:jwt-bearer");

    const assertion = params.get("assertion") ?? "";
    const [header, claim, signature] = assertion.split(".") as [string, string, string];
    expect(decodeJwtPart(header)).toEqual({ alg: "RS256", typ: "JWT" });
    const decodedClaim = decodeJwtPart(claim);
    expect(decodedClaim.iss).toBe(creds.clientEmail);
    expect(decodedClaim.scope).toBe("https://www.googleapis.com/auth/firebase.messaging");
    expect(decodedClaim.aud).toBe(TOKEN_URL);
    expect(decodedClaim.iat).toBe(Math.floor(NOW / 1000));
    expect(decodedClaim.exp).toBe(Math.floor(NOW / 1000) + 3600);

    // 公開鍵で署名を検証（自前署名が正しく行われていること）
    const valid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      publicKey,
      base64UrlToBytes(signature),
      new TextEncoder().encode(`${header}.${claim}`),
    );
    expect(valid).toBe(true);
  });

  it("期限内の 2 回目はキャッシュを返し fetch しない", async () => {
    const fetchMock = mockTokenResponse({ access_token: "access-1", expires_in: 3600 });
    vi.stubGlobal("fetch", fetchMock);

    const { getFcmAccessToken } = await import("./access-token");
    const first = await getFcmAccessToken(creds, NOW);
    const second = await getFcmAccessToken(creds, NOW + 60_000);

    expect(first).toBe("access-1");
    expect(second).toBe("access-1");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("期限切れ後は再取得する", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access_token: "access-1", expires_in: 3600 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access_token: "access-2", expires_in: 3600 }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const { getFcmAccessToken } = await import("./access-token");
    const first = await getFcmAccessToken(creds, NOW);
    // 期限（3600s）を超えて呼ぶ → 再取得
    const second = await getFcmAccessToken(creds, NOW + 3600_000 + 1);

    expect(first).toBe("access-1");
    expect(second).toBe("access-2");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("token エンドポイントが !ok なら throw する", async () => {
    const fetchMock = mockTokenResponse({ error: "invalid_grant" }, false, 401);
    vi.stubGlobal("fetch", fetchMock);

    const { getFcmAccessToken } = await import("./access-token");
    await expect(getFcmAccessToken(creds, NOW)).rejects.toThrow(/401/);
  });
});
