// FCM 送信に必要なサービスアカウント認証情報（Worker のシークレット由来）。
export type FcmCredentials = {
  projectId: string;
  clientEmail: string;
  privateKey: string;
};

// Service Worker の onBackgroundMessage が参照する data-only ペイロード。
// FCM の data フィールドは string→string のみ許容されるため、値はすべて文字列で渡す。
export type FcmPushPayload = {
  title: string;
  body: string;
  taskId: string;
  sessionStart: string;
  entryId?: string;
};

// sendFcm の結果。unregistered=true は失効トークン（呼び出し側で fcm_tokens から削除する）。
export type FcmSendResult = {
  ok: boolean;
  unregistered: boolean;
};
