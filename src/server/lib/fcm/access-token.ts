import type { FcmCredentials } from "./types";

// ────────────────────────────────────────
// FCM HTTP v1 用の access_token を取得する。
//
// サービスアカウントで RS256 JWT を WebCrypto 署名 → Google OAuth で
// access_token に交換する。firebase-admin は Node 前提で Workers では
// 動かないため、依存ライブラリなしの自前署名 + fetch で完結させる。
//
// access_token は ~1h 有効。モジュールスコープにキャッシュし、毎分の
// Cron で使い回す（期限の少し手前で再取得する）。
// ────────────────────────────────────────

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const GRANT_TYPE = "urn:ietf:params:oauth:grant-type:jwt-bearer";
const TOKEN_LIFETIME_SEC = 3600;
// 期限ちょうどで使うと送信時に失効しうるので、少し手前で再取得する。
const EXPIRY_MARGIN_MS = 60_000;

type CacheEntry = { token: string; expiresAt: number };
// clientEmail 単位でキャッシュ（複数サービスアカウントが混在しても衝突しない）。
const tokenCache = new Map<string, CacheEntry>();

const bytesToBase64Url = (bytes: Uint8Array): string => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const textToBase64Url = (text: string): string => bytesToBase64Url(new TextEncoder().encode(text));

// PEM（PKCS#8）を DER の ArrayBuffer に変換する。env で \n エスケープされた改行も復元する。
const pemToPkcs8 = (pem: string): ArrayBuffer => {
  const base64 = pem
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s+/g, "");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
};

const importPrivateKey = (privateKey: string): Promise<CryptoKey> =>
  crypto.subtle.importKey(
    "pkcs8",
    pemToPkcs8(privateKey),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );

const buildSignedJwt = async (creds: FcmCredentials, nowMs: number): Promise<string> => {
  const iat = Math.floor(nowMs / 1000);
  const header = textToBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = textToBase64Url(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: SCOPE,
      aud: TOKEN_URL,
      iat,
      exp: iat + TOKEN_LIFETIME_SEC,
    }),
  );
  const signingInput = `${header}.${claim}`;
  const key = await importPrivateKey(creds.privateKey);
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(signingInput),
  );
  return `${signingInput}.${bytesToBase64Url(new Uint8Array(signature))}`;
};

export const getFcmAccessToken = async (
  creds: FcmCredentials,
  nowMs: number = Date.now(),
): Promise<string> => {
  const cached = tokenCache.get(creds.clientEmail);
  if (cached && cached.expiresAt > nowMs + EXPIRY_MARGIN_MS) return cached.token;

  const assertion = await buildSignedJwt(creds, nowMs);
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: GRANT_TYPE, assertion }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`FCM access_token の取得に失敗しました (status: ${res.status}): ${body}`);
  }
  const json = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache.set(creds.clientEmail, {
    token: json.access_token,
    expiresAt: nowMs + json.expires_in * 1000,
  });
  return json.access_token;
};
