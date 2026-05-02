import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  sendDefaultPii: true,

  // パフォーマンス: dev 100%, prod 10%
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,

  // スタックフレームにローカル変数の値を添付
  includeLocalVariables: true,

  // development では送信しない
  enabled: process.env.NODE_ENV !== "development",
});
