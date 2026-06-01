# インフラ設計書

**更新日**: 2026-05-31
**対象スタック**: Cloudflare Workers + Cloudflare Workers Static Assets + Turso (libSQL)

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでのインフラ・デプロイ・環境管理を定義する。旧スタック（Vercel + Supabase + Prisma + Supabase Edge Functions）からの段階的移行は #482 関連 Issue で進行中。具体値・ワークフローは PoC（#484）で確定する。

---

## 1. 構成

| サービス | 用途 |
|---------|------|
| Cloudflare Workers | API サーバー（Hono）の実行基盤 |
| Cloudflare Workers Static Assets | Web（Vite + React Router）の静的配信 |
| Turso (libSQL) | DB（SQLite ベース、Embedded Replica で分散） |
| Cloudflare KV / Durable Objects | レートリミット・キャッシュ（実装は PoC で確定） |
| Cloudflare Cron Triggers | 定期ジョブ（Push 送信・物理削除ジョブ等） |
| Firebase Cloud Messaging | Push 通知（FCM v1 API） |
| Cloudflare Observability / Sentry | エラー監視・ログ（`@sentry/cloudflare`、PoC 時確定） |

---

## 2. 環境

| 環境 | Turso DB | Cloudflare | ローカル設定 |
|------|----------|-----------|-------------|
| local | dev 用 Turso DB（or ローカル replica） | `wrangler dev` | `.dev.vars` / `.env.local` |
| preview | preview 用 Turso DB | Workers（`[env.preview]`） | Cloudflare Secrets |
| production | 本番用 Turso DB | Workers（`[env.production]`） | Cloudflare Secrets |

- 環境ごとに **別々の Turso DB** を用意し、接続先を環境変数で切り替える（[database.md](../development/database.md) 参照）
- Cloudflare 側は `wrangler.toml` の `[env.preview]` / `[env.production]` で環境を分離

---

## 3. デプロイフロー

Web（Vite Static）と API（Hono Worker）をそれぞれ Cloudflare Workers にデプロイする。

| 対象 | コマンド | 内容 |
|------|---------|------|
| API（Hono Worker） | `wrangler deploy --env <env>` | `src/server/` をバンドルして Workers にデプロイ |
| Web（Vite Static） | `vite build` → `wrangler deploy --env <env>` | ビルド成果物を Workers Static Assets として配信 |

- デプロイは **GitHub Actions** で `main` → production / PR・staging → preview に振り分ける（ワークフローは PoC で確定）
- DB マイグレーションはデプロイ前に環境別に適用（次節参照）

> **PoC（#484）の確定事項**: preview は当面**公開デプロイしない**（公開 URL を作らない要件）。`wrangler dev --env preview`（ローカル workerd）+ クラウド preview Turso DB で検証する。上記の preview 公開デプロイ（GitHub Actions + `wrangler deploy --env preview`）は Cloudflare Access + 独自ドメイン整備フェーズで追加する。詳細は [development/infrastructure/poc-results.md](../development/infrastructure/poc-results.md) / [environments.md](../development/infrastructure/environments.md)。

### CI/CD（想定）

| トリガー | 対象環境 | 処理 |
|---------|---------|------|
| PR / staging | preview | lint → typecheck → test → `db:migrate:dev` → `wrangler deploy --env preview` |
| main へ merge | production | 同上 → `db:migrate:prod` → `wrangler deploy --env production` |

---

## 4. 環境変数・Secret 管理

### 管理場所

| 種別 | 管理場所 | 用途 |
|------|---------|------|
| ローカル（API） | `.dev.vars`（wrangler 慣習）/ `.env.local` | `wrangler dev` 実行時の環境変数 |
| ローカル（Web） | `.env.local`（`VITE_` プレフィックス） | Vite ビルド時にクライアントへ埋め込み |
| preview / production（Secret） | Cloudflare Workers Secrets（`wrangler secret put ... --env <env>`） | トークン・署名鍵などの機密値 |
| preview / production（非機密 vars） | `wrangler.toml` の `[env.<env>.vars]` | 公開しても問題ない設定値 |
| CI（マイグレーション・デプロイ） | GitHub Secrets | GitHub Actions からの DB 適用・`wrangler deploy` |

### 主な環境変数（想定）

| 変数名 | 区分 | 説明 |
|--------|------|------|
| `TURSO_DATABASE_URL` | Secret | Turso DB の URL（`libsql://...`） |
| `TURSO_AUTH_TOKEN` | Secret | Turso 認証トークン |
| `BETTER_AUTH_SECRET` | Secret | Better Auth セッション署名鍵 |
| `BETTER_AUTH_URL` | vars | Better Auth のベース URL |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Secret | Google OAuth |
| `VITE_API_URL` | Web（公開） | Web → API のベース URL |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Secret | FCM 送信用サービスアカウント（Push 維持時） |

> 実際のキー名は実装時に `.env.example` で確定・共有する。

### ルール

- `.env*` / `.dev.vars`（`.env.example` を除く）は `.gitignore` に含め、**絶対にコミットしない**
- 機密値は **Cloudflare Workers Secrets**（`wrangler secret put`）で管理し、`wrangler.toml` には書かない
- 新しい環境変数を追加した場合は `.env.example` とこのドキュメントを更新する
- Web 用の公開変数は `VITE_` プレフィックスのみ（プレフィックスなしはバンドルに含まれない）

---

## 5. DB マイグレーション運用

Drizzle Kit で管理する。詳細は [database.md](../development/database.md) を参照。

| コマンド | 用途 |
|---------|------|
| `npm run db:generate` | スキーマ変更から migration SQL を生成 |
| `npm run db:migrate` | ローカル DB に適用 |
| `npm run db:migrate:dev` | preview DB に適用 |
| `npm run db:migrate:prod` | 本番 DB に適用 |

- preview / 本番への適用は **GitHub Actions** から実行し、手元から本番 DB を直接叩かない
- 本番では `db:push` を**絶対に使わない**（migration history がずれる）

---

## 6. Push 通知（FCM）

ポモドーロ完了時の Push 通知。旧スタックの「Supabase Edge Function + pg_cron」を、新スタックでは **Cloudflare Cron Triggers + Worker handler** に置き換える。

### 処理フロー（想定）

1. **Cloudflare Cron Triggers**（毎分）が送信用 Worker を起動
2. `pomodoro_schedules` から通知予定時刻を過ぎた未送信レコードを取得（Drizzle）
3. 該当ユーザーの Push トークン（`push_subscriptions`）を取得
4. サービスアカウント JWT で Google OAuth2 アクセストークンを生成
5. FCM v1 API で Push 送信
6. スケジュールの送信済みフラグを更新、無効トークンを削除

- 関連 API: `POST/DELETE /api/push-subscriptions`、`POST/DELETE /api/pomodoro-schedules`（[api-routes.md](../development/api-routes.md) 参照）
- 実装詳細・Cron 設定は PoC（#484）以降で確定

---

## 7. エラー監視・ログ

| 手段 | 内容 |
|------|------|
| Cloudflare Observability | Workers の標準ログ・メトリクス（`wrangler tail` でリアルタイム確認） |
| Sentry（`@sentry/cloudflare`） | エラーイベント・トレース送信（採用可否は PoC で確定） |
| 構造化ログ | Hono の `error` middleware で構造化ログを出力 |

```json
{
  "level": "error",
  "message": "エラーメッセージ",
  "stack": "スタックトレース",
  "timestamp": "2026-05-31T12:00:00.000Z"
}
```

環境タグは Cloudflare の環境（`[env.preview]` / `[env.production]`）で振り分ける。ローカル（`wrangler dev`）では監視サービスへの送信を無効化する。

---

## 8. セキュリティヘッダー

Hono の `secure-headers` middleware で全レスポンスに付与する（旧 `next.config.ts` の置き換え）。

| ヘッダー | 値 |
|---------|-----|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains; preload` |
| `Content-Security-Policy` | 接続先（Turso / API / FCM 等）に合わせて実装時に確定 |

詳細は [api-routes.md](../development/api-routes.md) のセキュリティ節を参照。

---

## 9. DB バックアップ

Turso のバックアップ・PITR を利用する（プランごとの保持期間は契約時に確定）。Embedded Replica により読み取りは各エッジに分散し、書き込みはプライマリに集約される。

---

## 10. 旧スタックからの移行マッピング

| 旧（Vercel / Supabase / Prisma） | 新（Cloudflare / Turso / Drizzle） |
|---|---|
| Vercel ホスティング | Cloudflare Workers（API）+ Static Assets（Web） |
| Supabase PostgreSQL | Turso (libSQL) |
| Prisma マイグレーション（GitHub Actions） | Drizzle Kit（GitHub Actions） |
| Vercel 環境変数 | `wrangler.toml` vars + Cloudflare Secrets |
| GitHub Secrets（DB URL 等） | GitHub Secrets（Turso / Cloudflare token） |
| Supabase Edge Function + pg_cron（Push） | Cloudflare Cron Triggers + Worker handler |
| `next.config.ts` セキュリティヘッダー | Hono `secure-headers` |
| Sentry (`@sentry/nextjs`) | Cloudflare Observability / `@sentry/cloudflare` |
| Supabase DB バックアップ | Turso バックアップ / PITR |
