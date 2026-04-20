# CLAUDE.md — momentio-web（フロントエンド）

必ず日本語で回答してください。

@AGENTS.md
@../backend/CLAUDE.md

---

## セキュリティルール

- **`.env*` ファイル（`.env.example` を除く）を絶対に読み込まないこと**
  - `Read` / `cat` / `head` / `grep` 等で `.env`、`.env.development`、`.env.production`、`.env.local` の中身を参照してはならない
  - 環境変数の値（API キー・シークレット・パスワード等）をコンテキストに取り込まない
  - 環境変数のキー名を確認したい場合は `.env.example` のみ参照すること
- **シークレット情報をコード・コミットメッセージ・PR 本文に含めないこと**

---

## プロジェクト概要

個人向けタイムトラッキング × 振り返りアプリ「Momentio」の **フロントエンド**。

| 項目 | 内容 |
|------|------|
| フレームワーク | Next.js 16 (App Router) |
| 言語 | TypeScript |
| スタイリング | Tailwind CSS v4 |
| UIライブラリ | shadcn/ui（導入予定） |
| パッケージマネージャ | npm |

### リポジトリ構成

| リポジトリ | パス | 説明 |
|-----------|------|------|
| momentio-api | `../backend/` | Rails 8 API / PostgreSQL |
| **momentio-web（このリポジトリ）** | `../frontend/` | Next.js 16 (App Router) / TypeScript / Tailwind CSS v4 |

Issue は https://github.com/masahiro96848/momentio-web/issues で管理する。

---

## ドキュメント参照

### overview/ — プロダクト共通仕様（momentio-api で一元管理）

プロダクト仕様・戦略・アーキテクチャ・インフラは `../backend/docs/overview/` で一元管理。
修正時はバックエンドリポジトリの該当ファイルを直接編集すること。

| ドキュメント | 内容 |
| --- | --- |
| [`../backend/docs/overview/product-requirements.md`](../backend/docs/overview/product-requirements.md) | プロダクト要求仕様書（PRD） |
| [`../backend/docs/overview/product-strategy.md`](../backend/docs/overview/product-strategy.md) | プロダクト戦略書 |
| [`../backend/docs/overview/system-architecture.md`](../backend/docs/overview/system-architecture.md) | アーキテクチャ設計書 |
| [`../backend/docs/overview/infrastructure.md`](../backend/docs/overview/infrastructure.md) | インフラ設計書 |
| [`../backend/docs/overview/guidelines.md`](../backend/docs/overview/guidelines.md) | 開発ガイドライン（ブランチ・コミット・PR） |

### development/ — フロントエンド開発

| ドキュメント | 内容 |
| --- | --- |
| [`docs/development/frontend-architecture.md`](docs/development/frontend-architecture.md) | フロントエンドアーキテクチャ |
| [`docs/development/coding-standards.md`](docs/development/coding-standards.md) | コーディング規約 |
| [`docs/development/state-and-hooks.md`](docs/development/state-and-hooks.md) | 状態管理・カスタムフック設計 |
| [`docs/development/design-system.md`](docs/development/design-system.md) | デザインシステム |
| [`docs/development/testing.md`](docs/development/testing.md) | テスト方針 |
| [`docs/development/screens.md`](docs/development/screens.md) | 画面仕様・ユーザーフロー |

### バックエンド開発

バックエンドの開発ガイドライン・コーディング規約は `../backend/docs/` を参照。

---

## ドキュメント更新ルール

**コードを変更した場合、必ず関連する docs ファイルも更新すること。**

| 変更内容 | 更新するドキュメント |
| --- | --- |
| 新機能の追加 | `../backend/docs/overview/product-requirements.md` |
| API エンドポイントの追加・変更 | `../backend/docs/overview/system-architecture.md` |
| 技術スタック・アーキテクチャの変更 | `../backend/docs/overview/system-architecture.md` |
| フロントエンドアーキテクチャの変更 | `docs/development/frontend-architecture.md` |
| 画面仕様の変更 | `docs/development/screens.md` |

---

## ディレクトリ構成

```
src/
├── app/                  # Next.js App Router（ルーティング）
│   ├── (auth)/           # 認証不要ページ（login, signup）
│   ├── (app)/            # 認証必須ページ（dashboard, focus, calendar 等）
│   └── layout.tsx
├── components/           # 共通コンポーネント
│   ├── ui/               # shadcn/ui ベースの基礎コンポーネント
│   └── layouts/          # レイアウトコンポーネント
├── features/             # 機能ごとのモジュール
│   ├── timer/            # タイムトラッキング・フォーカスモード
│   ├── tasks/            # タスク管理
│   ├── goals/            # ゴール管理
│   ├── reviews/          # 週次レビュー
│   ├── calendar/         # カレンダー表示
│   └── insights/         # インサイト・エネルギーマップ
├── lib/                  # ユーティリティ・API クライアント
│   ├── api/              # API 関数
│   └── utils/            # 汎用ユーティリティ
├── hooks/                # 共通カスタムフック
├── types/                # 型定義
└── constants/            # 定数（API ルート等）
```

---

## 画面一覧

| 画面名 | パス | 認証要否 |
| -------------- | ------------- | -------- |
| ランディング | `/` | 不要 |
| ログイン | `/login` | 不要 |
| 新規登録 | `/signup` | 不要 |
| ダッシュボード | `/dashboard` | 必須 |
| フォーカス | `/focus` | 必須 |
| カレンダー | `/calendar` | 必須 |
| ゴール一覧 | `/goals` | 必須 |
| ゴール詳細 | `/goals/[id]` | 必須 |
| 週次レビュー | `/reviews` | 必須 |
| インサイト | `/insights` | 必須 |
| 設定 | `/settings` | 必須 |

---

## 開発コマンド

```bash
npm run dev          # 開発サーバー起動（http://localhost:5173）
npm run build        # プロダクションビルド
npm run lint         # ESLint チェック
npm run typecheck    # TypeScript 型チェック
```

### 開発時の起動

```bash
# ターミナル1: バックエンド（momentio/backend/）
docker compose up

# ターミナル2: フロントエンド（momentio/frontend/）
npm run dev
```

| サービス | URL |
|---------|-----|
| Rails API | http://localhost:3000 |
| Next.js | http://localhost:5173 |
| PostgreSQL | localhost:54320 |

---

## コーディング規約

- Server Components をデフォルトとし、インタラクションが必要な場合のみ `"use client"` を使用
- 機能ごとに `features/` にモジュールを分割
- 共通 UI は `components/ui/` に配置（shadcn/ui ベース）
- Tailwind CSS のユーティリティクラスを使用（カスタム CSS は原則不要）
- レスポンシブ対応: モバイルファーストで `sm:` `md:` `lg:` を使用

詳細な命名規則・型注釈・import 順序・コメント規約は [`docs/development/coding-standards.md`](docs/development/coding-standards.md) を参照。

---

## クイックリファレンス

### 認証

- JWT は httpOnly Cookie（`_momentio_{env}`）で管理
- フロントエンドはトークンを直接扱わない
- `ApplicationController` が `before_action :authenticate_user!` を全体適用
- 認証不要なアクションは `skip_before_action :authenticate_user!` で明示的に除外

### ブランチ命名

`phase{nn}/issue-{番号}-{説明}`（例: `phase01/issue-66-tasks-table`）

### 環境変数

`.env.example`:

| 変数名 | 説明 |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | バックエンド API の URL（`http://localhost:3000`） |
