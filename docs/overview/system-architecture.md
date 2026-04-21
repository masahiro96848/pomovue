# システムアーキテクチャ設計書

**更新日**: 2026-04-21

---

## 技術スタック

| レイヤー | 技術 |
|---------|------|
| フレームワーク | Next.js 16 (App Router) |
| 言語 | TypeScript |
| スタイリング | Tailwind CSS v4 |
| UI ライブラリ | shadcn/ui（導入予定） |
| DB | Supabase PostgreSQL |
| ORM | Prisma 7 |
| 認証 | Supabase Auth (Google OAuth) |
| ホスティング | Vercel（予定） |
| パッケージマネージャ | npm |

## アーキテクチャ概要

```
[ブラウザ] → [Next.js (Vercel)]
                ├── App Router (フロントエンド)
                ├── API Routes (バックエンド)
                └── Prisma → [Supabase PostgreSQL]
```

フロントエンドとバックエンドを 1 つの Next.js アプリケーションに統合したフルスタック構成。
