# システムアーキテクチャ設計書

**更新日**: 2026-05-31
**対象スタック**: Cloudflare Workers (Hono) + Turso (Drizzle) + Better Auth + Vite (React Router v7)

---

## 0. このドキュメントの位置づけ

Phase 3 (#482) の新スタックでの全体アーキテクチャを定義する。旧スタック（Next.js + Vercel + Supabase + Prisma）からの段階的移行は #482 関連 Issue で進行中。

> **過渡的検討の経緯**: Phase 2 (#464) では opennextjs で全 Workers 一本化を試みたが Worker サイズが 21 MiB を超過。一時はハイブリッド構成（Vercel + Cloudflare Workers）を検討したが、Prisma + pg のバンドル肥大が無料枠を圧迫するため、Phase 3 でスタックごと刷新する判断に至った。詳細はクローズ済 #464 のコメント参照。

---

## 1. 技術スタック

| レイヤー | 技術 |
|---------|------|
| 言語 | TypeScript |
| Web フレームワーク | Vite + React Router v7（Library mode） |
| Web 状態管理 | TanStack Query |
| Web UI | shadcn/ui + Tailwind CSS v4 |
| API サーバー | Hono on Cloudflare Workers |
| バリデーション | Valibot（`@hono/valibot-validator`） |
| DB | Turso (libSQL, Embedded Replica) |
| ORM | Drizzle ORM |
| 認証 | Better Auth（Cookie + Bearer 両対応） |
| API 仕様管理 | Spec-first OpenAPI（`api-spec/openapi.yaml` 手書き） |
| API クライアント生成 | openapi-typescript + openapi-fetch |
| Web ホスティング | Cloudflare Workers Static Assets |
| API ホスティング | Cloudflare Workers |
| Push 通知 | Firebase Cloud Messaging (FCM) |
| エラー監視 | Cloudflare Observability / Sentry（`@sentry/cloudflare`、PoC 時確定） |
| Mobile（将来） | React Native（反響次第で着手） |
| パッケージマネージャ | npm |

---

## 2. アーキテクチャ概要

```
[ブラウザ / モバイル（将来）]
   │
   ├── Web: Cloudflare Workers Static Assets
   │        (Vite + React Router v7 / TanStack Query / shadcn/ui)
   │
   └── API: Cloudflare Workers (Hono)
              ├── Better Auth（認証ミドルウェア）
              ├── Valibot（入力検証）
              ├── Spec-first OpenAPI（api-spec/openapi.yaml が契約）
              └── Drizzle → [Turso (libSQL, Embedded Replica)]
```

旧構成（Next.js 1 アプリにフロント／API を統合）から、**フロント（Vite Static）と API（Hono Worker）を分離**する構成に変更。両方とも Cloudflare Workers 上で動く。API の契約は手書きの OpenAPI 仕様を Source of Truth とし、Web / Mobile クライアントは型を自動生成する。

- API 設計の詳細: [api-routes.md](../development/api-routes.md) / [openapi-workflow.md](../development/openapi-workflow.md)
- DB 設計の詳細: [database.md](../development/database.md) / [drizzle-conventions.md](../development/drizzle-conventions.md)
- 認証の詳細: [auth.md](../development/auth.md) / [better-auth-setup.md](../development/better-auth-setup.md)
- インフラ・デプロイの詳細: [infrastructure.md](./infrastructure.md)

---

## 3. セキュリティ

| 対策 | 実装 |
|------|------|
| 認証 | Better Auth（Web: Cookie `SameSite=Lax` / Mobile: Bearer Token） |
| 認可 | 全クエリで `userId` フィルタ（Drizzle `where`）。Turso に RLS がないためアプリ層で担保 |
| レートリミット | Hono middleware（Cloudflare KV / Durable Objects）。認証 5回/分、一般 60回/分 |
| セキュリティヘッダー | Hono `secure-headers` middleware（全レスポンスに付与） |
| CSRF 保護 | Web: Cookie `SameSite=Lax` / Mobile: Bearer Token のため CSRF 不成立 |

認可の最重要規約（`userId` フィルタ徹底・RLS 代替）は [database.md](../development/database.md) / [drizzle-conventions.md](../development/drizzle-conventions.md) を参照。

---

## 4. 旧スタックからの移行マッピング

| 旧（Next.js / Vercel / Supabase / Prisma） | 新（Cloudflare / Turso / Drizzle / Better Auth） |
|---|---|
| Vercel（Next.js ホスティング） | Cloudflare Workers Static Assets（Web）+ Workers（API） |
| Next.js App Router + API Routes | Vite + React Router v7（Web）+ Hono（API） |
| Supabase PostgreSQL | Turso (libSQL) |
| Prisma 7 | Drizzle ORM |
| Supabase Auth (Google OAuth) | Better Auth (Google OAuth, Cookie + Bearer) |
| `next.config.ts` セキュリティヘッダー | Hono `secure-headers` middleware |
| Proxy（旧 Middleware）レートリミット | Hono rate-limit middleware（Cloudflare KV / DO） |
| Sentry (`@sentry/nextjs`) | Cloudflare Observability / `@sentry/cloudflare`（PoC 時確定） |
| TanStack Query は新規 | Web 状態管理として導入 |
