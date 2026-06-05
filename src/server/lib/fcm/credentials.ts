import type { AppEnv } from "@server/types";
import type { FcmCredentials } from "./types";

// env から FCM サービスアカウント情報を取り出す。
// いずれかが未設定（preview/local で未投入など）なら null を返し、呼び出し側で送信をスキップさせる。
export const readFcmCredentials = (env: AppEnv["Bindings"]): FcmCredentials | null => {
  const projectId = env.FIREBASE_PROJECT_ID;
  const clientEmail = env.FIREBASE_CLIENT_EMAIL;
  const privateKey = env.FIREBASE_PRIVATE_KEY;
  if (!projectId || !clientEmail || !privateKey) return null;
  return { projectId, clientEmail, privateKey };
};
