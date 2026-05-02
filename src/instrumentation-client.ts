import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  sendDefaultPii: true,

  // パフォーマンス: dev 100%, prod 10%（無料枠 10,000件/月を節約）
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,

  // リプレイ: 通常セッションは録画しない、エラー時のみ100%録画
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,

  integrations: [Sentry.replayIntegration()],

  // development では送信しない
  enabled: process.env.NODE_ENV !== "development",
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
