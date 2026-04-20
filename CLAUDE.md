# CLAUDE.md

必ず日本語で回答してください。

@AGENTS.md

---

## セキュリティルール

- **`.env*` ファイル（`.env.example` を除く）を絶対に読み込まないこと**
  - 環境変数の値（API キー・シークレット等）をコンテキストに取り込まない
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

| リポジトリ | 説明 |
|-----------|------|
| `momentio-api` | Rails バックエンド API |
| **`momentio-web`（このリポジトリ）** | Next.js フロントエンド |

Issue は https://github.com/masahiro96848/momentio-web/issues で管理する。
プロダクト全体の PRD・戦略書は `momentio-api` リポジトリの `docs/` を参照。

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

| 画面名         | パス          | 認証要否 |
| -------------- | ------------- | -------- |
| ランディング   | `/`           | 不要     |
| ログイン       | `/login`      | 不要     |
| 新規登録       | `/signup`     | 不要     |
| ダッシュボード | `/dashboard`  | 必須     |
| フォーカス     | `/focus`      | 必須     |
| カレンダー     | `/calendar`   | 必須     |
| ゴール一覧     | `/goals`      | 必須     |
| ゴール詳細     | `/goals/[id]` | 必須     |
| 週次レビュー   | `/reviews`    | 必須     |
| インサイト     | `/insights`   | 必須     |
| 設定           | `/settings`   | 必須     |

---

## 開発コマンド

```bash
npm run dev          # 開発サーバー起動（http://localhost:3000）
npm run build        # プロダクションビルド
npm run lint         # ESLint チェック
npm run typecheck    # TypeScript 型チェック（要追加）
```

---

## コーディング規約

### コンポーネント設計

- Server Components をデフォルトとし、インタラクションが必要な場合のみ `"use client"` を使用
- 機能ごとに `features/` にモジュールを分割
- 共通 UI は `components/ui/` に配置（shadcn/ui ベース）

### 命名規則

| 対象 | 規則 | 例 |
|------|------|-----|
| コンポーネント | PascalCase | `TimerCard.tsx` |
| フック | camelCase（use 接頭辞） | `useTimer.ts` |
| ユーティリティ | camelCase | `formatTime.ts` |
| 型定義 | PascalCase | `TimeEntry.ts` |
| 定数 | UPPER_SNAKE_CASE | `API_ROUTES` |
| ディレクトリ | kebab-case | `time-entries/` |

### スタイル

- Tailwind CSS のユーティリティクラスを使用
- カスタム CSS は原則不要（Tailwind で対応）
- レスポンシブ対応: モバイルファーストで `sm:` `md:` `lg:` を使用

---

## 環境変数

`.env.example`:

| 変数名 | 説明 |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | バックエンド API の URL（`http://localhost:3000`） |
