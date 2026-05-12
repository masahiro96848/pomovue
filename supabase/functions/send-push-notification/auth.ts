// deno-lint-ignore-file
// @ts-nocheck
// ────────────────────────────────────────
// Google OAuth2 アクセストークン取得
//
// Firebase サービスアカウントの秘密鍵で JWT を生成し、
// Google OAuth2 エンドポイントからアクセストークンを取得する。
// ────────────────────────────────────────

const base64UrlEncode = (data) => {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

export const getAccessToken = async (serviceAccount) => {
  if (!serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error("Service account missing client_email or private_key");
  }

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  };

  const unsignedToken = `${base64UrlEncode(header)}.${base64UrlEncode(payload)}`;

  // PEM → DER 形式に変換して秘密鍵をインポート
  let privateKey;
  try {
    const pemContent = serviceAccount.private_key
      .replace(/-----BEGIN PRIVATE KEY-----/g, "")
      .replace(/-----END PRIVATE KEY-----/g, "")
      .replace(/\n/g, "");
    const binaryDer = Uint8Array.from(atob(pemContent), (c) => c.charCodeAt(0));

    privateKey = await crypto.subtle.importKey(
      "pkcs8",
      binaryDer,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"],
    );
  } catch (err) {
    throw new Error(`Failed to import private key: ${err.message}`);
  }

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    privateKey,
    new TextEncoder().encode(unsignedToken),
  );

  let signatureBinary = "";
  for (const byte of new Uint8Array(signature)) {
    signatureBinary += String.fromCharCode(byte);
  }
  const signatureBase64Url = btoa(signatureBinary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const jwt = `${unsignedToken}.${signatureBase64Url}`;

  // JWT でアクセストークンを取得
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });

  const tokenData = await tokenResponse.json();

  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error(
      `OAuth token request failed (${tokenResponse.status}): ${JSON.stringify(tokenData)}`,
    );
  }

  return tokenData.access_token;
};
