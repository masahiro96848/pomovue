# PoC 検証結果（#484 / Phase 3a）

**更新日**: 2026-06-01
**対象**: 新スタック（Vite + React Router v7 / Hono on Cloudflare Workers / Drizzle + Turso / Better Auth / Spec-first OpenAPI）への移行可否を実証する PoC

> [overview/system-architecture.md](../../overview/system-architecture.md) で定めた新スタックを、最小構成で実際に動かして検証した記録。環境構成の確定事項は [environments.md](./environments.md) を正とする。

---

## 結論: 新スタック採用 = **Go**

全ステップが検証をクリアし、技術的な阻害要因は見つからなかった。Phase 3 を新スタックで進める。

唯一の保留は **Google OAuth**（公開 URL を持つ staging が必要なため、Cloudflare Access + 独自ドメイン整備時に対応）。それまでは Better Auth の email/password でログインフローを検証する。

---

## 検証結果サマリ

| Step | 内容 | 結果 |
|------|------|------|
| 1 | Hono + Drizzle + ローカル libSQL | OK — Worker から libSQL に接続し CRUD（`_poc/pings`）が動作 |
| 2 | Better Auth（Cookie + Bearer） | OK — sign-up / sign-in / get-session / sign-out、Cookie と Bearer の両方で `userId` 解決 |
| 3 | Spec-first OpenAPI + Swagger UI | OK — `api-spec/openapi.yaml` を Source of Truth に型生成・`/docs` 配信まで通った |
| 4 | バンドルサイズ実測（Free 枠 3 MiB） | OK — gzip **約 377 KiB**（Free 枠の約 12%）。十分な余裕 |
| 5 | Turso クラウド + preview 検証 | OK — クラウド preview Turso に接続し、ローカル workerd で認証フロー一式を確認 |

---

## ステップ別メモ

### Step 1: Hono + Drizzle + ローカル libSQL

- `drizzle-orm/libsql` + `@libsql/client/web` で Worker から接続。per-request で Drizzle Client を生成する形に確定。
- ローカルは `file:./local.db`（または `turso db shell http://127.0.0.1:8080`）で検証。

### Step 2: Better Auth（Cookie + Bearer）

- Drizzle adapter でセッション/ユーザーを管理。Web は Cookie（HttpOnly / SameSite=Lax）、将来の Mobile 向けに Bearer Token も払い出せることを確認。
- `requireAuth` middleware でセッション検証 → `c.set("userId", ...)` のパターンが成立。

### Step 3: Spec-first OpenAPI + Swagger UI

- `api-spec/openapi.yaml`（OpenAPI 3.1.0）を契約の Source of Truth に。
- `npm run api:lint`（redocly）で lint、`npm run api:gen`（openapi-typescript）で `src/external/api-client/generated/types.ts` を生成（gitignore 対象）。
- Worker は `[[rules]] type = "Text"`（`fallthrough = true`）で yaml を文字列 import し、`/api-spec/openapi.yaml`・`/docs`（Swagger UI）を配信。公開は `ENABLE_API_DOCS` フラグで local / preview のみに限定。
- ワークフロー詳細は [openapi-workflow.md](../openapi-workflow.md)。

### Step 4: バンドルサイズ実測

- gzip 約 376.87 KiB。Cloudflare Workers Free 枠の 3 MiB 上限に対し約 12% で、今後の機能追加にも余裕がある。

### Step 5: Turso クラウド + preview 検証

- preview 用クラウド Turso DB（`pomovue-preview`）に migration を適用し、テーブル作成を確認。
- **公開 URL は作らず**、`npm run dev -- --env preview`（ローカル workerd）からクラウド Turso に接続して検証する方針に確定（[environments.md](./environments.md) 参照）。
- 確認した挙動: health 200 / sign-up 200 / Cookie で `/api/me` → `userId` 取得 / 未認証 → 401 / Bearer → `userId`。DB 経由 `/api/_poc/pings` も 200。
- `wrangler dev --remote` は不安定（`internal error; reference=...`）だったため不採用。CF 固有バインディング非使用ゆえローカル workerd で等価に検証できる。
- 接続先 URL + シークレットは `.dev.vars.preview`（`.dev.vars.*` で gitignore）に集約し、`wrangler.toml` には非機密フラグのみ残す。

---

## 積み残し / 次フェーズへの申し送り

- **Google OAuth**: 公開 staging（Access + 独自ドメイン）整備後に対応。
- **旧スタック撤去**: Next.js / Prisma / Supabase のコードを段階的に削除。`test:ci` の旧スタック由来の失敗は移行完了まで残存する想定。
- **eslint 設定**: 新スタック向けに `eslint.config.mjs` を整備。
- **preview 公開デプロイ**: Access + 独自ドメインのフェーズで GitHub Actions + `wrangler deploy --env preview` を追加。
- **db:migrate:dev / db:migrate:prod スクリプト**: preview/本番への適用フローを本実装時に確定（現状 PoC では接続先をインライン指定で適用）。
