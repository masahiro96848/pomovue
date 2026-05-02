# システムアーキテクチャ設計書

**更新日**: 2026-05-02

---

## 技術スタック

| レイヤー | 技術 |
|---------|------|
| フレームワーク | Next.js 16 (App Router) |
| 言語 | TypeScript |
| スタイリング | Tailwind CSS v4 |
| UI ライブラリ | shadcn/ui |
| DB | Supabase PostgreSQL |
| ORM | Prisma 7 |
| 認証 | Supabase Auth (Google OAuth) |
| エラー監視 | Sentry |
| ホスティング | Vercel |
| パッケージマネージャ | npm |

## アーキテクチャ概要

```
[ブラウザ] → [Next.js (Vercel)]
                ├── App Router (フロントエンド)
                ├── API Routes (バックエンド)
                └── Prisma → [Supabase PostgreSQL]
```

フロントエンドとバックエンドを 1 つの Next.js アプリケーションに統合したフルスタック構成。

## セキュリティ

| 対策 | 実装 |
|------|------|
| 認証 | Supabase Auth（Cookie ベース、`SameSite=Lax`） |
| 認可 | 全 API で `userId` フィルタ（Prisma `where` 句） |
| レートリミット | Proxy（旧 Middleware）で IP ベース制限（認証: 5回/分、一般: 60回/分） |
| セキュリティヘッダー | `next.config.ts` で X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy を設定 |
| CSRF 保護 | Supabase Cookie の `SameSite=Lax` による保護 |
