# インフラ設計書

**更新日**: 2026-05-01

---

## 構成

| サービス | 用途 |
|---------|------|
| Vercel | Next.js ホスティング |
| Supabase | PostgreSQL / Auth / Storage |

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

## エラーログ

`handleApiError` で構造化ログを出力。Vercel Functions ログで確認可能。

```json
{
  "level": "error",
  "message": "エラーメッセージ",
  "stack": "スタックトレース",
  "timestamp": "2026-05-01T12:00:00.000Z"
}
```

将来的に外部ログサービス（Sentry 等）の導入を検討。

---

## DB バックアップ

| プラン | バックアップ頻度 | 保持期間 |
|--------|----------------|---------|
| Free | 日次 | 7 日間 |
| Pro | 日次 + PITR | 7 日間 |
