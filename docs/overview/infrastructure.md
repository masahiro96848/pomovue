# インフラ設計書

**更新日**: 2026-05-16

---

## 構成

| サービス | 用途 |
|---------|------|
| Vercel | Next.js ホスティング |
| Supabase | PostgreSQL / Auth / Storage / Edge Functions |
| Firebase | Cloud Messaging（FCM Push 通知） |
| Sentry | エラー監視 / パフォーマンス計測 |

## 環境

| 環境 | Supabase プロジェクト | Vercel | env ファイル |
|------|---------------------|--------|-------------|
| local | Docker ローカル（pomovue-local） | — | `.env.local` |
| preview | pomovue-dev | Vercel Preview | `.env.dev` |
| production | pomovue-prod | Vercel Production | `.env.prod` |

- 環境詳細: `docs/development/infrastructure/environments.md`
- リリース動作確認: `docs/development/infrastructure/release-checklist.md`

---

## 本番環境構成

### Vercel

| 項目 | 値 |
|------|-----|
| Framework | Next.js（自動検出） |
| Root Directory | `project/` |
| Node.js Version | 22.x |
| Build Command | `npm run build` |
| Install Command | `npm install` |
| デプロイブランチ | `main` → Production / `staging` + PR → Preview |

### Supabase

| 項目 | 値 |
|------|-----|
| リージョン | `ap-northeast-1`（東京） |
| 認証 | Google OAuth（Supabase Auth） |
| DB 接続 | PgBouncer（Transaction mode / ポート 6543） |

---

## 環境変数

### 管理場所

| 環境 | 管理場所 | 用途 |
|------|---------|------|
| ローカル | `.env.local` | ローカル開発（Docker Supabase 接続） |
| Preview DB 操作 | `.env.dev` | ローカルから `migrate:deploy:dev` 実行時のみ |
| Production DB 操作 | `.env.prod` | ローカルから `migrate:deploy:prod` 実行時のみ |
| Preview ランタイム | Vercel Environment Variables（Preview） | staging / PR Preview のビルド・実行 |
| Production ランタイム | Vercel Environment Variables（Production） | 本番のビルド・実行 |
| CI（マイグレーション） | GitHub Secrets | GitHub Actions からの DB マイグレーション自動適用 |

### Vercel 環境変数

Vercel ダッシュボード → Settings → Environment Variables で管理。

| 変数名 | 公開 | 説明 |
|--------|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | クライアント | Supabase プロジェクト URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | クライアント | Supabase anon キー |
| `SUPABASE_SERVICE_ROLE_KEY` | サーバーのみ | Supabase service role キー |
| `DATABASE_URL` | サーバーのみ | PgBouncer 経由接続文字列 |
| `DIRECT_URL` | サーバーのみ | 直接接続文字列（マイグレーション用） |
| `NEXT_PUBLIC_SITE_URL` | クライアント | サイト URL |
| `NEXT_PUBLIC_SENTRY_DSN` | クライアント | Sentry DSN |
| `SENTRY_ORG` | サーバーのみ | Sentry 組織名 |
| `SENTRY_PROJECT` | サーバーのみ | Sentry プロジェクト名 |
| `SENTRY_AUTH_TOKEN` | サーバーのみ | ソースマップアップロード用トークン |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | クライアント | Firebase API キー |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | クライアント | Firebase Auth ドメイン |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | クライアント | Firebase プロジェクト ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | クライアント | Firebase Storage バケット |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | クライアント | Firebase Messaging 送信者 ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | クライアント | Firebase アプリ ID |
| `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | クライアント | FCM Web Push 証明書キー |

### GitHub Secrets

GitHub → Settings → Secrets and variables → Actions で管理。
DB マイグレーション自動化（GitHub Actions）で使用。

| Secret 名 | 用途 |
|-----------|------|
| `DATABASE_URL_DEV` | staging マージ時 → pomovue-dev DB にマイグレーション適用 |
| `DIRECT_URL_DEV` | 同上（直接接続） |
| `DATABASE_URL_PROD` | main マージ時 → pomovue-prod DB にマイグレーション適用 |
| `DIRECT_URL_PROD` | 同上（直接接続） |
| `SUPABASE_ACCESS_TOKEN` | Edge Function デプロイ用アクセストークン |
| `SUPABASE_PROJECT_REF_DEV` | pomovue-dev プロジェクトの Reference ID |
| `SUPABASE_PROJECT_REF_PROD` | pomovue-prod プロジェクトの Reference ID |

### ルール

- `.env*` ファイル（`.env.example` を除く）は `.gitignore` に含め、絶対にコミットしない
- 新しい環境変数を追加した場合は `.env.example` とこのドキュメントを更新する
- Vercel の環境変数を変更した場合は再デプロイが必要

---

## Prisma マイグレーション運用

### 自動適用（GitHub Actions）

staging / main へのマージ時に `project/prisma/migrations/` に変更があれば、GitHub Actions が対応する DB にマイグレーションを自動適用する。

| トリガー | 対象 DB | ワークフロー |
|---------|--------|------------|
| staging に push | pomovue-dev | `.github/workflows/deploy.yml` |
| main に push | pomovue-prod | `.github/workflows/deploy.yml` |

マイグレーションファイルに変更がなければ Actions は実行されない。

### 手動コマンド

| コマンド | 用途 |
|---------|------|
| `npm run migrate:dev` | ローカル DB にマイグレーション作成＆適用 |
| `npm run migrate:deploy:dev` | preview DB にマイグレーション適用（手動） |
| `npm run migrate:deploy:prod` | 本番 DB にマイグレーション適用（手動） |

- `migrate deploy` は既存のマイグレーションファイルを順番に適用する
- 本番では `migrate dev` を**絶対に使わない**（データロスのリスク）
- Vercel ビルド時に `postinstall` で `prisma generate` が自動実行される
- 通常は GitHub Actions による自動適用を使い、手動コマンドはトラブル時のみ使用する

詳細: `docs/development/infrastructure/migration-guide.md`

---

## Edge Function デプロイ運用

### 自動デプロイ（GitHub Actions）

staging / main へのマージ時に `supabase/functions/**` に変更があれば、GitHub Actions が対応する Supabase プロジェクトに Edge Function を自動デプロイする。

| トリガー | 対象 | ワークフロー |
|---------|------|------------|
| staging に push | pomovue-dev | `.github/workflows/deploy-edge-functions.yml` |
| main に push | pomovue-prod | `.github/workflows/deploy-edge-functions.yml` |

### 必要な GitHub Secrets

| Secret | 取得方法 |
|--------|---------|
| `SUPABASE_ACCESS_TOKEN` | Supabase ダッシュボード → Account → Access Tokens で発行 |
| `SUPABASE_PROJECT_REF_DEV` | pomovue-dev の Settings → General → Reference ID |
| `SUPABASE_PROJECT_REF_PROD` | pomovue-prod の Settings → General → Reference ID |

### 破壊的変更の手順

1. 新カラム追加 + アプリ側を両対応
2. データ移行
3. 旧カラム削除

---

## DB トリガー

Supabase Auth でユーザー作成時に `public.users` へ同期するトリガーを設定する。
各環境の SQL Editor で以下を実行（Prisma migrate deploy 後）。

詳細: `docs/development/infrastructure/environments.md`

---

## エラー監視（Sentry）

Sentry でエラー監視・パフォーマンス計測を行う。

| 項目 | 設定 |
|------|------|
| プラン | Developer（無料） |
| エラーイベント上限 | 5,000件/月 |
| パフォーマンス上限 | 10,000件/月 |
| リプレイ上限 | 50件/月 |
| データ保持 | 30日 |
| アラート通知 | Slack |

### 監視対象

| レイヤー | 設定ファイル | 対象 |
|---------|------------|------|
| クライアント | `sentry.client.config.ts` | ブラウザ側 JS エラー |
| サーバー | `sentry.server.config.ts` | API Routes / RSC エラー |
| Edge | `sentry.edge.config.ts` | Proxy エラー |
| API 共通 | `src/lib/api-response.ts` | `handleApiError` で予期しないエラーを自動送信 |
| グローバル | `src/app/global-error.tsx` | App Router エラーバウンダリ |

### サンプリングレート

| 種別 | レート | 理由 |
|------|--------|------|
| パフォーマンス | 10% | 無料枠節約 |
| リプレイ（エラー時） | 100% | エラー再現に必要 |
| リプレイ（通常） | 0% | 無料枠節約 |

### 環境タグ

`VERCEL_ENV`（Vercel が自動設定）を使用して environment を振り分け。

| 環境 | タグ |
|------|------|
| ローカル | `development` |
| Preview | `preview` |
| 本番 | `production` |

ローカル環境（`NODE_ENV === "development"`）では Sentry への送信を無効化。

### 構造化ログ

`handleApiError` で構造化ログも併用して出力。Vercel Functions ログで確認可能。

```json
{
  "level": "error",
  "message": "エラーメッセージ",
  "stack": "スタックトレース",
  "timestamp": "2026-05-01T12:00:00.000Z"
}
```

---

## セキュリティヘッダー

`next.config.ts` で全ルート (`/(.*)`) に以下のセキュリティヘッダーを設定している。

| ヘッダー | 値 | 説明 |
|---------|-----|------|
| `X-Content-Type-Options` | `nosniff` | MIME タイプスニッフィング防止 |
| `X-Frame-Options` | `DENY` | iframe 埋め込み禁止 |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | リファラー情報の制限 |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | デバイス API の無効化 |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains; preload` | HTTPS 強制（HSTS preload 対応） |
| `Content-Security-Policy` | 下記参照 | コンテンツの読み込み元を制限 |

### CSP ディレクティブ

| ディレクティブ | 値 | 説明 |
|--------------|-----|------|
| `default-src` | `'self'` | デフォルトは同一オリジンのみ |
| `script-src` | `'self' 'unsafe-inline' https://www.gstatic.com https://www.googletagmanager.com`（開発時: `+ 'unsafe-eval'`） | スクリプトの読み込み元（Firebase SDK 含む） |
| `worker-src` | `'self' blob:` | Web Worker の読み込み元 |
| `style-src` | `'self' 'unsafe-inline'` | スタイルシートの読み込み元 |
| `img-src` | `'self' data: https:` | 画像の読み込み元 |
| `connect-src` | `'self' https://*.supabase.co https://*.sentry.io https://fcm.googleapis.com https://fcmregistrations.googleapis.com https://firebaseinstallations.googleapis.com ...` | API 接続先（FCM 含む） |
| `frame-ancestors` | `'none'` | iframe 埋め込み禁止（CSP 版） |
| `form-action` | `'self'` | フォーム送信先を同一オリジンに制限 |
| `object-src` | `'none'` | プラグイン（Flash 等）の読み込み禁止 |
| `base-uri` | `'self'` | `<base>` タグの URI を同一オリジンに制限 |

---

## Supabase Edge Functions

### send-push-notification

ポモドーロ完了時の FCM Push 通知を送信する Edge Function。

| 項目 | 値 |
|------|-----|
| ランタイム | Deno |
| 呼び出し | pg_cron（毎分） |
| 環境変数 | `FIREBASE_SERVICE_ACCOUNT_JSON`（Edge Function Secrets） |

#### 処理フロー

1. `pomodoro_schedules` から通知予定時刻を過ぎた未送信レコードを取得
2. 該当ユーザーの `fcm_tokens` を取得
3. Google OAuth2 アクセストークンを生成（サービスアカウント JWT）
4. FCM v1 API で Push 通知を送信
5. スケジュールの `notified` フラグを `true` に更新
6. 無効トークン（UNREGISTERED）を自動削除

#### 権限設定

Edge Function は `service_role` キーで DB にアクセスするため、以下の GRANT が必要。

```sql
GRANT ALL ON public.pomodoro_schedules TO service_role;
GRANT ALL ON public.fcm_tokens TO service_role;
```

> マイグレーション `20260511070954_grant_service_role_pomodoro_tables` で管理。

#### pg_cron 設定

```sql
SELECT cron.schedule(
  'send-pomodoro-push',
  '* * * * *',
  $$SELECT net.http_post(
    url := '<SUPABASE_URL>/functions/v1/send-push-notification',
    headers := jsonb_build_object('Authorization', 'Bearer <ANON_KEY>'),
    body := '{}'::jsonb
  )$$
);
```

---

## DB バックアップ

| プラン | バックアップ頻度 | 保持期間 |
|--------|----------------|---------|
| Free | 日次 | 7 日間 |
| Pro | 日次 + PITR | 7 日間 |
