# インフラ設計書

**更新日**: 2026-05-02

---

## 構成

| サービス | 用途 |
|---------|------|
| Vercel | Next.js ホスティング |
| Supabase | PostgreSQL / Auth / Storage |
| Sentry | エラー監視 / パフォーマンス計測 |

## 環境

| 環境 | Supabase プロジェクト | Vercel | env ファイル |
|------|---------------------|--------|-------------|
| local | Docker ローカル（pomovue-local） | — | `.env.local` |
| preview | pomovue-dev | Vercel Preview | `.env.dev` |
| production | pomovue-prod | Vercel Production | `.env.prod` |

詳細: `docs/development/infrastructure/environments.md`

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
| デプロイブランチ | `main` → Production / PR → Preview |

### Supabase

| 項目 | 値 |
|------|-----|
| リージョン | `ap-northeast-1`（東京） |
| 認証 | Google OAuth（Supabase Auth） |
| DB 接続 | PgBouncer（Transaction mode / ポート 6543） |

---

## 環境変数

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

---

## Prisma マイグレーション運用

### コマンド

| コマンド | 用途 |
|---------|------|
| `npm run migrate:dev` | ローカル DB にマイグレーション作成＆適用 |
| `npm run migrate:deploy:dev` | preview DB にマイグレーション適用 |
| `npm run migrate:deploy:prod` | 本番 DB にマイグレーション適用 |

- `migrate deploy` は既存のマイグレーションファイルを順番に適用する
- 本番では `migrate dev` を**絶対に使わない**（データロスのリスク）
- Vercel ビルド時に `postinstall` で `prisma generate` が自動実行される

詳細: `docs/development/infrastructure/migration-guide.md`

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

## DB バックアップ

| プラン | バックアップ頻度 | 保持期間 |
|--------|----------------|---------|
| Free | 日次 | 7 日間 |
| Pro | 日次 + PITR | 7 日間 |
