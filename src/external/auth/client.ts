import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// Better Auth の Web クライアント（Cookie セッション）。
// dev は Vite proxy 経由で /api/auth/* を同一オリジン扱いにして Cookie を成立させるため、
// baseURL は未指定（現在のオリジン）を基本とし、別オリジン API のときだけ VITE_API_URL を使う。
export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_URL,
  // サーバ（better-auth.ts）の user.additionalFields を宣言で合わせ、
  // session.user に拡張フィールド（onboardedAt 等）を型付けする。
  plugins: [
    inferAdditionalFields({
      user: {
        timezone: { type: "string", required: false, input: false },
        weeklyPomodoroGoal: { type: "number", required: false, input: false },
        usagePurpose: { type: "string", required: false, input: false },
        onboardedAt: { type: "date", required: false, input: false },
        deletedAt: { type: "date", required: false, input: false },
      },
    }),
  ],
});

export const { signIn, signUp, signOut, useSession, getSession } = authClient;
