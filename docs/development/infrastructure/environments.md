# 環境構成

**更新日**: 2026-06-01
**対象スタック**: Cloudflare Workers (+ Static Assets) / Turso (libSQL) / Drizzle / Better Auth

> インフラ全体の設計は [overview/infrastructure.md](../../overview/infrastructure.md) を正とする。本書は開発者向けの **環境変数・ローカル/preview/本番のセットアップ手順** をまとめる。具体値・ワークフローは PoC（#484）以降で確定する。

---

## 環境一覧

| 環境 | DB | 実行基盤 | ローカル設定 |
|------|----|---------|-------------|
| local | dev 用 Turso DB or ローカル libSQL ファイル | `wrangler dev`（API）/ `vite`（Web） | `.dev.vars` / `.env.local` |
| preview | preview 用 Turso DB | Cloudflare Workers（`[env.preview]`） | Cloudflare Workers Secrets |
| production | 本番用 Turso DB | Cloudflare Workers（`[env.production]`） | Cloudflare Workers Secrets |

- 環境ごとに **別々の Turso DB** を用意し、接続先を環境変数で切り替える（[database.md](../database.md) 参照）
- Cloudflare 側は `wrangler.toml` の `[env.preview]` / `[env.production]` で分離する

---

## 環境変数ファイル

| ファイル | 用途 | Git 管理 |
|----------|------|----------|
| `.dev.vars` | `wrangler dev`（API）実行時の環境変数（wrangler 慣習） | `.gitignore` 対象 |
| `.env.local` | Vite（Web）ビルド時にクライアントへ埋め込む `VITE_` 変数 | `.gitignore` 対象 |
| `.env.example` | 環境変数のテンプレート | Git 管理 |

> 旧スタックの `.env.dev` / `.env.prod`（Prisma の `migrate:deploy` 用）は廃止。preview / 本番への適用は GitHub Actions + Cloudflare Workers Secrets で行う（後述）。

---

## 必要な環境変数

### DB（Turso）

| 変数名 | 区分 | 説明 |
|--------|------|------|
| `TURSO_DATABASE_URL` | Secret（サーバー） | Turso DB の URL（`libsql://...` / ローカルは `file:./local.db`） |
| `TURSO_AUTH_TOKEN` | Secret（サーバー） | Turso 認証トークン（ローカルファイル接続時は不要） |

### 認証（Better Auth / Google OAuth）

| 変数名 | 区分 | 説明 |
|--------|------|------|
| `BETTER_AUTH_SECRET` | Secret（サーバー） | セッション署名鍵 |
| `BETTER_AUTH_URL` | vars（サーバー） | Better Auth のベース URL |
| `GOOGLE_CLIENT_ID` | Secret（サーバー） | Google OAuth クライアント ID |
| `GOOGLE_CLIENT_SECRET` | Secret（サーバー） | Google OAuth クライアントシークレット |

### Web（クライアント / `VITE_` プレフィックス）

| 変数名 | 区分 | 説明 |
|--------|------|------|
| `VITE_API_URL` | クライアント | Web → API のベース URL |

> `VITE_` を付けた変数のみビルド時にクライアントへ埋め込まれる。プレフィックスなしの変数はバンドルに含まれない。

### Firebase（FCM Push 通知）

| 変数名 | 区分 | 説明 |
|--------|------|------|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Secret（サーバー） | FCM v1 送信用サービスアカウント JSON（Cron Worker が使用） |
| `VITE_FIREBASE_API_KEY` | クライアント | Firebase API キー |
| `VITE_FIREBASE_AUTH_DOMAIN` | クライアント | Firebase Auth ドメイン |
| `VITE_FIREBASE_PROJECT_ID` | クライアント | Firebase プロジェクト ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | クライアント | Firebase Storage バケット |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | クライアント | Firebase Messaging 送信者 ID |
| `VITE_FIREBASE_APP_ID` | クライアント | Firebase アプリ ID |
| `VITE_FIREBASE_VAPID_KEY` | クライアント | FCM Web Push 証明書キー |

### 監視・計測（採用可否は PoC で確定）

| 変数名 | 区分 | 説明 |
|--------|------|------|
| `SENTRY_DSN` | Secret（サーバー） | `@sentry/cloudflare` 用 DSN |
| `VITE_SENTRY_DSN` | クライアント | Web 側 Sentry DSN |
| `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` | Secret（CI） | ソースマップアップロード用 |
| `VITE_GA_MEASUREMENT_ID` | クライアント | Google Analytics 測定 ID |

> 実際のキー名・必須/任意は実装時に `.env.example` で確定・共有する。

### ルール

- `.env*` / `.dev.vars`（`.env.example` を除く）は `.gitignore` に含め、**絶対にコミットしない**
- 機密値は **Cloudflare Workers Secrets**（`wrangler secret put <KEY> --env <env>`）で管理し、`wrangler.toml` には書かない
- 非機密の設定値は `wrangler.toml` の `[env.<env>.vars]` に置く
- 新しい環境変数を追加したら `.env.example` と本書・[infrastructure.md](../../overview/infrastructure.md) を更新する

---

## ローカル環境（Turso + wrangler dev）

> 旧スタックの Docker Supabase は廃止。ローカル DB は **libSQL ファイル**（手軽）または **dev 用 Turso DB**（本番に近い）を使う。

### 前提

- Node.js / npm
- Turso CLI（クラウド DB を使う場合）: `brew install tursodatabase/tap/turso`
- Wrangler（Cloudflare）: 依存に含まれる（`npx wrangler ...`）

### .env.local / .dev.vars の設定

```env
# .dev.vars（API: wrangler dev 用）
TURSO_DATABASE_URL=file:./local.db
# TURSO_AUTH_TOKEN はローカルファイル接続では不要
BETTER_AUTH_SECRET=<ローカル用のランダム文字列>
BETTER_AUTH_URL=http://localhost:8787
GOOGLE_CLIENT_ID=<dev 用 OAuth クライアント ID>
GOOGLE_CLIENT_SECRET=<dev 用 OAuth シークレット>
FIREBASE_SERVICE_ACCOUNT_JSON=<dev 用サービスアカウント JSON>
```

```env
# .env.local（Web: Vite 用。VITE_ のみクライアントへ埋め込まれる）
VITE_API_URL=http://localhost:8787
VITE_FIREBASE_API_KEY=<...>
VITE_FIREBASE_AUTH_DOMAIN=<...>
VITE_FIREBASE_PROJECT_ID=<...>
VITE_FIREBASE_STORAGE_BUCKET=<...>
VITE_FIREBASE_MESSAGING_SENDER_ID=<...>
VITE_FIREBASE_APP_ID=<...>
VITE_FIREBASE_VAPID_KEY=<...>
```

> dev 用 Turso DB を使う場合は `TURSO_DATABASE_URL=libsql://...` と `TURSO_AUTH_TOKEN=...` に差し替える（`turso db show <name>` / `turso db tokens create <name>` で取得）。

### マイグレーション適用 + 起動

```bash
npm run db:migrate   # ローカル DB にマイグレーション適用（drizzle/）
npm run dev          # Web 開発サーバー（Vite）
npx wrangler dev      # API（Hono Worker）をローカル実行
```

> 認証はアプリ側（Better Auth）で行うため、旧 Supabase の `handle_new_user` トリガー（`auth.users` → `public.users`）は不要になった。ユーザー作成は Better Auth のフックで `users` テーブルに書き込む（[auth.md](../auth.md) 参照）。

---

## Preview 環境（Cloudflare Workers `[env.preview]` + preview Turso DB）

### 概要

PR / staging への push で GitHub Actions が **preview 環境**へデプロイする。preview 用の Turso DB に接続する。

### Secret / vars の設定

```bash
# 機密値（環境ごとに登録）
npx wrangler secret put TURSO_DATABASE_URL --env preview
npx wrangler secret put TURSO_AUTH_TOKEN --env preview
npx wrangler secret put BETTER_AUTH_SECRET --env preview
# ... GOOGLE_*, FIREBASE_SERVICE_ACCOUNT_JSON も同様

# 非機密値は wrangler.toml の [env.preview.vars] に記述
```

### マイグレーション / デプロイ（GitHub Actions）

```bash
npm run db:migrate:dev               # preview Turso DB に適用
npx wrangler deploy --env preview     # API（Hono Worker）をデプロイ
vite build && npx wrangler deploy --env preview   # Web（Static Assets）
```

---

## Production 環境（Cloudflare Workers `[env.production]` + 本番 Turso DB）

### Secret / vars の設定

preview と同様に `--env production` で登録する。

### デプロイフロー

```
main にマージ → GitHub Actions
  → db:migrate:prod（本番 Turso DB にマイグレーション適用）
  → wrangler deploy --env production（API / Web）
```

> 本番では `db:push` を**絶対に使わない**（スキーマと migration history がずれる）。`db:migrate:prod` を使う。

---

## デプロイフロー全体像

```
feature ブランチで開発（npm run dev / wrangler dev）
  ↓
PR 作成 → CI（lint:check / typecheck / test:ci / build）
  ↓
preview デプロイ（Cloudflare Workers [env.preview]）
  → db:migrate:dev（preview Turso DB）
  → wrangler deploy --env preview（API / Web）
  ↓
preview URL で動作確認
  ↓
main にマージ
  → db:migrate:prod（本番 Turso DB）
  → wrangler deploy --env production（API / Web）
  → Cloudflare Cron Triggers が Push 送信ジョブを定期実行
```

---

## npm スクリプト一覧

| コマンド | 用途 |
|----------|------|
| `npm run dev` | Web 開発サーバー（Vite） |
| `npx wrangler dev` | API（Hono Worker）のローカル実行 |
| `npm run build` | Web プロダクションビルド |
| `npm run db:generate` | スキーマ変更から migration SQL を生成（`drizzle/`） |
| `npm run db:migrate` | ローカル DB にマイグレーション適用 |
| `npm run db:migrate:dev` | preview Turso DB に適用 |
| `npm run db:migrate:prod` | 本番 Turso DB に適用 |
| `npm run db:studio` | Drizzle Studio で DB 閲覧 |

> 詳細なマイグレーション運用は [migration-guide.md](./migration-guide.md) を参照。
