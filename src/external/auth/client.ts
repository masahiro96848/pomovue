import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// Better Auth の Web クライアント（Cookie セッション）。
// dev は Vite proxy 経由で /api/auth/* を同一オリジン扱いにして Cookie を成立させる。
// このため dev では常に同一オリジン（baseURL 未指定）を使い、別オリジン API を指す
// VITE_API_URL は本番ビルド時のみ採用する（dev に残った VITE_API_URL で CORS 失敗するのを防ぐ）。
export const authClient = createAuthClient({
  baseURL: import.meta.env.DEV ? undefined : import.meta.env.VITE_API_URL,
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
