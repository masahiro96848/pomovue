# Pomovue

個人向けタイムトラッキング × 振り返りアプリ。ポモドーロで集中して振り返る — **Pomo**doro + Re**vue**(view) の造語。

## 技術スタック

| 項目                 | 内容                                                    |
| -------------------- | ------------------------------------------------------- |
| Web フロント         | Vite + React 19 + React Router v7（Library mode / SPA） |
| 状態管理             | TanStack Query                                          |
| API                  | Hono on Cloudflare Workers                              |
| 言語                 | TypeScript                                              |
| スタイリング         | Tailwind CSS v4                                         |
| UI ライブラリ        | shadcn/ui                                               |
| DB                   | Turso (libSQL)                                          |
| ORM                  | Drizzle ORM                                             |
| バリデーション       | Valibot                                                 |
| API 仕様             | Spec-first OpenAPI（`api-spec/openapi.yaml`）+ openapi-fetch |
| 認証                 | Better Auth (Google OAuth)                              |
| パッケージマネージャ | npm                                                     |

> Phase 3 (#482) で上記の新スタックへ移行中。リポジトリには旧スタック（Next.js / Prisma / Supabase）のコードが一部残るが、**`CLAUDE.md` と `docs/` は新スタックを正**とする。

## セットアップ

```bash
npm install

# 環境変数を用意（.env.example をコピーして埋める）
cp .env.example .dev.vars   # API（wrangler dev 用）
cp .env.example .env.local  # Web（Vite 用。VITE_ 変数のみ埋め込まれる）

# ローカル DB にマイグレーションを適用
npm run db:migrate
```

## 開発

```bash
npm run dev          # Web 開発サーバー（Vite）
npx wrangler dev     # API（Hono Worker）のローカル実行
npm run build        # プロダクションビルド
npm run lint:check   # ESLint + Prettier（CI と同じチェック）
npm run typecheck    # 型チェック
npm run test:ci      # テスト（CI と同じ 1 回実行）
npm run db:generate  # スキーマ変更から migration SQL を生成（drizzle/）
npm run db:migrate   # ローカル DB にマイグレーション適用
npm run db:studio    # Drizzle Studio で DB を閲覧
```

詳細な環境構成は [docs/development/infrastructure/environments.md](docs/development/infrastructure/environments.md) を参照。

## ドキュメント

- [docs/README.md](docs/README.md) — ドキュメント一覧（索引）
- [CLAUDE.md](CLAUDE.md) — プロジェクト概要・アーキテクチャ原則・コーディング規約
- [docs/overview/product-requirements.md](docs/overview/product-requirements.md) — PRD
- [docs/overview/system-architecture.md](docs/overview/system-architecture.md) — アーキテクチャ設計
- [docs/overview/infrastructure.md](docs/overview/infrastructure.md) — インフラ設計

Issue は https://github.com/masahiro96848/pomovue/issues で管理する。
