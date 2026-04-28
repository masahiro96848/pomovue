# CLAUDE.md — Pomovue

必ず日本語で回答してください。

@AGENTS.md

---

## セキュリティルール

- **`.env*` ファイル（`.env.example` を除く）を絶対に読み込まないこと**
  - `Read` / `cat` / `head` / `grep` 等で `.env`、`.env.development`、`.env.production`、`.env.local` の中身を参照してはならない
  - 環境変数の値（API キー・シークレット・パスワード等）をコンテキストに取り込まない
  - 環境変数のキー名を確認したい場合は `.env.example` のみ参照すること
- **シークレット情報をコード・コミットメッセージ・PR 本文に含めないこと**

---

## プロジェクト概要

個人向けタイムトラッキング × 振り返りアプリ「Pomovue」。
ポモドーロで集中して振り返る — Pomodoro + Review(Vue) の造語。

| 項目 | 内容 |
|------|------|
| フレームワーク | Next.js 16 (App Router) |
| 言語 | TypeScript |
| スタイリング | Tailwind CSS v4 |
| UIライブラリ | shadcn/ui（導入予定） |
| DB | Supabase PostgreSQL |
| ORM | Prisma 7 |
| 認証 | Supabase Auth (Google OAuth) |
| パッケージマネージャ | npm |

Issue は https://github.com/masahiro96848/pomovue/issues で管理する。

---

## ドキュメント参照

### overview/ — プロダクト共通仕様

| ドキュメント | 内容 |
| --- | --- |
| [`docs/overview/product-requirements.md`](docs/overview/product-requirements.md) | プロダクト要求仕様書（PRD） |
| [`docs/overview/product-strategy.md`](docs/overview/product-strategy.md) | プロダクト戦略書 |
| [`docs/overview/system-architecture.md`](docs/overview/system-architecture.md) | アーキテクチャ設計書 |
| [`docs/overview/infrastructure.md`](docs/overview/infrastructure.md) | インフラ設計書 |
| [`docs/overview/guidelines.md`](docs/overview/guidelines.md) | 開発ガイドライン（ブランチ・コミット・PR） |

### development/ — 開発ドキュメント

| ドキュメント | 内容 |
| --- | --- |
| [`docs/development/architecture.md`](docs/development/architecture.md) | Next.js フルスタックアーキテクチャ |
| [`docs/development/coding-standards.md`](docs/development/coding-standards.md) | コーディング規約 |
| [`docs/development/database.md`](docs/development/database.md) | DB 設計・Prisma・マイグレーション |
| [`docs/development/api-routes.md`](docs/development/api-routes.md) | API Routes 設計 |
| [`docs/development/auth.md`](docs/development/auth.md) | 認証・認可 |
| [`docs/development/state-and-hooks.md`](docs/development/state-and-hooks.md) | 状態管理・カスタムフック設計 |
| [`docs/development/design-system.md`](docs/development/design-system.md) | デザインシステム |
| [`docs/development/testing.md`](docs/development/testing.md) | テスト方針 |
| [`docs/development/screens.md`](docs/development/screens.md) | 画面仕様・ユーザーフロー |
| [`docs/development/pomodoro-timer.md`](docs/development/pomodoro-timer.md) | ポモドーロタイマー仕様 |

---

## ドキュメント更新ルール

**コードを変更した場合、必ず関連する docs ファイルも更新すること。**

| 変更内容 | 更新するドキュメント |
| --- | --- |
| 新機能の追加 | `docs/overview/product-requirements.md` |
| API エンドポイントの追加・変更 | `docs/development/api-routes.md` |
| 技術スタック・アーキテクチャの変更 | `docs/overview/system-architecture.md` |
| DB スキーマの変更 | `docs/development/database.md` |
| アーキテクチャの変更 | `docs/development/architecture.md` |
| 画面仕様の変更 | `docs/development/screens.md` |

---

## ディレクトリ構成

```
src/
├── app/                        # Next.js App Router（ルーティング）
│   ├── (authenticated)/        # 認証必須ページ（dashboard, goals, settings 等）
│   ├── (guest)/                # 認証不要ページ（LP, login, signup）
│   ├── api/                 # API Routes（REST エンドポイント）
│   └── layout.tsx              # ルートレイアウト
├── features/                   # 機能単位で凝集
│   └── {feature}/
│       ├── types/              #   ドメイン型・enum
│       ├── hooks/              #   単一画面 feature 用
│       │   ├── query/          #     useGet*.ts — データ取得 + 状態管理
│       │   └── mutation/       #     useCreate*.ts, useUpdate*.ts, useDelete*.ts
│       ├── list/               #   一覧画面（list/detail パターン）
│       │   ├── hooks/          #     一覧用 hooks
│       │   └── components/     #     一覧用 components
│       ├── detail/             #   詳細画面（list/detail パターン）
│       │   ├── hooks/          #     詳細用 hooks
│       │   └── components/     #     詳細用 components
│       └── components/
│           ├── server/         #   RSC テンプレート
│           └── client/         #   Container/Presenter パターン
├── shared/                     # アプリ全体で使う汎用リソース
│   ├── components/
│   │   ├── ui/                 #   Button, Input, Modal 等
│   │   ├── layouts/            #   AppLayout, Sidebar
│   │   └── shared/             #   PageHeader, EmptyState 等
│   ├── providers/              #   AuthProvider
│   ├── hooks/                  #   useAuth
│   └── lib/                    #   utils.ts
├── external/                   # 外部連携層
│   ├── dto/                    #   Zod スキーマ + 入出力型
│   ├── client/                 #   Prisma, Supabase
│   └── handler/                #   auth.server.ts
├── lib/                        # サーバー側ユーティリティ
├── constants/                  # 定数
├── test/                       # テストセットアップ・ユーティリティのみ
└── styles/                     # グローバル CSS
```

---

## 開発コマンド

```bash
npm run dev          # 開発サーバー起動（http://localhost:5173）
npm run build        # プロダクションビルド
npm run lint         # ESLint チェック
npm run typecheck    # TypeScript 型チェック
make help            # Makefile コマンド一覧
```

---

## クイックリファレンス

### 認証

- Supabase Auth（Google OAuth）でセッション管理
- Cookie ベースのセッション（`@supabase/ssr`）

### ブランチ命名

`phase{nn}/issue-{番号}-{説明}`（例: `phase01/issue-66-tasks-table`）

### 環境変数

`.env.example` を参照。
