# 環境構成

**更新日**: 2026-06-01
**対象スタック**: Cloudflare Workers (+ Static Assets) / Turso (libSQL) / Drizzle / Better Auth

> インフラ全体の設計は [overview/infrastructure.md](../../overview/infrastructure.md) を正とする。本書は開発者向けの **環境変数・ローカル/preview/本番のセットアップ手順** をまとめる。
>
> **PoC（#484）の結論を反映済み。** preview は**公開 URL を作らず**、ローカル workerd（`wrangler dev --env preview`）からクラウドの preview Turso DB に接続して検証する方針に確定した。公開デプロイ（GitHub Actions + `wrangler deploy`）は Cloudflare Access + 独自ドメインを整備するまで保留する。検証結果の詳細は [poc-results.md](./poc-results.md) を参照。

---

## 環境一覧

| 環境 | DB | 実行基盤 | ローカル設定 |
|------|----|---------|-------------|
| local | dev 用 Turso DB or ローカル libSQL ファイル | `wrangler dev`（API）/ `vite`（Web） | `.dev.vars` / `.env.local` |
| preview | preview 用 Turso DB（クラウド） | ローカル workerd（`wrangler dev --env preview`）— **公開 URL なし** | `.dev.vars.preview` |
| production | 本番用 Turso DB | Cloudflare Workers（`[env.production]`） | Cloudflare Workers Secrets |

- 環境ごとに **別々の Turso DB** を用意し、接続先を環境変数で切り替える（[database.md](../database.md) 参照）
- Cloudflare 側は `wrangler.toml` の `[env.preview]` / `[env.production]` で分離する
- **preview は公開デプロイしない**（PoC で確定）。`wrangler dev --env preview` でローカル workerd を起動し、接続先だけクラウドの preview Turso DB にする。詳細は後述の「Preview 環境」セクションを参照

---

## 環境変数ファイル

| ファイル | 用途 | Git 管理 |
|----------|------|----------|
| `.dev.vars` | `wrangler dev`（API）実行時の環境変数（wrangler 慣習） | `.gitignore` 対象 |
| `.dev.vars.preview` | `wrangler dev --env preview` 用の環境変数（preview Turso の接続先 URL + シークレット） | `.gitignore` 対象（`.dev.vars.*`） |
| `.env.local` | Vite（Web）ビルド時にクライアントへ埋め込む `VITE_` 変数 | `.gitignore` 対象 |
| `.env.example` | 環境変数のテンプレート | Git 管理 |

> `wrangler dev --env <env>` は `.dev.vars.<env>` を優先して読み込む（無ければ `.dev.vars` にフォールバック）。preview の `TURSO_DATABASE_URL` も「接続先メタデータを git に残さない」方針で `wrangler.toml` ではなく `.dev.vars.preview` に置く。`wrangler.toml` の `[env.preview.vars]` には非機密フラグ（`ENABLE_API_DOCS`）のみ残す。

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

### API ドキュメント（Swagger UI）

| 変数名 | 区分 | 説明 |
|--------|------|------|
| `ENABLE_API_DOCS` | vars（サーバー） | `"true"` のとき `/docs`（Swagger UI）と `/api-spec/openapi.yaml` を公開する。**local / preview のみ有効化**し、本番では未設定にして無効化する |

> `wrangler.toml` の `[vars]`（local）と `[env.preview.vars]` に `ENABLE_API_DOCS = "true"` を置く。本番（`[env.production]`）には置かず、ドキュメントを外部公開しない。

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

### 概要（PoC #484 で確定）

preview は **公開 URL を作らない**。ローカルの workerd を `wrangler dev --env preview` で起動し、接続先 DB だけクラウドの preview Turso にして検証する。

- **公開デプロイ（`wrangler deploy --env preview` + GitHub Actions）は当面採用しない。** 「誰でも見れる URL を作らない」要件のため。
- このアプリは Cloudflare 固有のバインディング（KV / D1 / R2 等）を使わず、Turso へは HTTPS で接続するだけなので、**ローカル workerd + クラウド Turso でも実運用とほぼ等価に検証できる**。
- `wrangler dev --remote`（Cloudflare 側で実行するプレビュー）は PoC 時点で不安定（`internal error; reference=...` でクラッシュ）だったため使わない。
- `wrangler.toml` の `[env.preview]`（`pomovue-preview`）設定は、将来 **Cloudflare Access + 独自ドメイン**で常設デプロイする時のために残してある。その段階で `wrangler secret put --env preview` による Secret 管理へ移行する。

### 接続先 / Secret の設定（`.dev.vars.preview`）

接続先 URL とシークレットはすべて `.dev.vars.preview`（`.gitignore` 対象）に置き、git には含めない。`wrangler.toml` には残さない。

```env
# .dev.vars.preview（wrangler dev --env preview が読み込む。コミットしない）
TURSO_DATABASE_URL=libsql://<preview-db>.turso.io
TURSO_AUTH_TOKEN=<turso db tokens create <preview-db> で発行>
BETTER_AUTH_SECRET=<preview 用のランダム文字列（openssl rand -hex 32）>
BETTER_AUTH_URL=http://localhost:8787
```

> 値をシェル履歴やコンテキストに残さず生成・登録する例:
> `{ echo "TURSO_AUTH_TOKEN=$(turso db tokens create <preview-db>)"; } >> .dev.vars.preview`

### マイグレーション適用 + 起動 + 検証

```bash
# preview Turso DB に migration を適用（接続先をインラインで指定）
TURSO_DATABASE_URL=libsql://<preview-db>.turso.io \
TURSO_AUTH_TOKEN="$(turso db tokens create <preview-db>)" \
  npm run db:migrate

# ローカル workerd を preview 設定で起動（localhost:8787、公開 URL なし）
npm run dev -- --env preview

# 動作確認（別ターミナル）
curl http://localhost:8787/                 # health
curl http://localhost:8787/api/me           # 認証必須（Cookie / Bearer で userId 取得）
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
preview 検証（公開デプロイなし）
  → preview Turso DB に migration 適用
  → npm run dev -- --env preview（ローカル workerd + クラウド Turso）
  → localhost:8787 で動作確認
  ↓
main にマージ
  → db:migrate:prod（本番 Turso DB）
  → wrangler deploy --env production（API / Web）
  → Cloudflare Cron Triggers が Push 送信ジョブを定期実行
```

> preview の**公開デプロイ**（GitHub Actions + `wrangler deploy --env preview` で常設 URL）は、Cloudflare Access + 独自ドメインを整備したフェーズで追加する。それまでは上記のローカル workerd 検証で代替する。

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
